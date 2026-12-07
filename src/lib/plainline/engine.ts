import { CLUSTERS, COUSINS, TOOLS, type Cluster, type Tool } from "./synonyms.ts";
import type { Check, Gap, Inputs, Issue, Packet, Profile, Swap } from "./types.ts";
import {
  asProof,
  cleanBullet,
  findSurfaces,
  fold,
  hasPhone,
  hasPhrase,
  joinAnd,
  languageIssues,
  scrub,
  sentences,
  splitLines,
  splitSkills,
  words,
} from "./text.ts";

type Kind = "cluster" | "tool";

type CatalogItem = {
  id: string;
  name: string;
  kind: Kind;
  forms: string[];
};

type Span = {
  id: string;
  name: string;
  kind: Kind;
  start: number;
  end: number;
  surface: string;
};

const CATALOG: CatalogItem[] = [
  ...CLUSTERS.map((item: Cluster) => ({
    id: item.id,
    name: item.name,
    kind: "cluster" as const,
    forms: [...item.forms].sort((a, b) => b.length - a.length),
  })),
  ...TOOLS.map((item: Tool) => ({
    id: `tool:${item.id}`,
    name: item.name,
    kind: "tool" as const,
    forms: [...item.forms].sort((a, b) => b.length - a.length),
  })),
];

function collect(text: string): Span[] {
  const kept: Span[] = [];
  for (const item of CATALOG) {
    const found: Span[] = [];
    for (const form of item.forms) {
      if (form.length < 3 && form !== "ach" && form !== "a/r" && form !== "a/p" && form !== "g/l" && form !== "sql" && form !== "vba" && form !== "phi") {
        continue;
      }
      for (const hit of findSurfaces(text, form)) {
        found.push({
          id: item.id,
          name: item.name,
          kind: item.kind,
          start: hit.start,
          end: hit.end,
          surface: hit.surface,
        });
      }
    }
    found.sort((a, b) => b.end - b.start - (a.end - a.start) || a.start - b.start);
    const local: Span[] = [];
    for (const span of found) {
      const overlaps = local.some((itemSpan) => span.start < itemSpan.end && span.end > itemSpan.start);
      if (overlaps) continue;
      local.push(span);
    }
    kept.push(...local);
  }
  return kept;
}

function uniqueById(spans: Span[]): Map<string, Span[]> {
  const map = new Map<string, Span[]>();
  for (const span of spans) {
    const list = map.get(span.id) ?? [];
    list.push(span);
    map.set(span.id, list);
  }
  return map;
}

function preferredSurface(spans: Span[]): string {
  return [...spans].sort((a, b) => b.surface.length - a.surface.length)[0]?.surface ?? "";
}

function recordBlob(profile: Profile): string {
  const education = profile.education
    .map((item) => `${item.credential} ${item.school} ${item.year}`)
    .join("\n");
  const roles = profile.roles
    .map((role) => `${role.title}\n${role.org}\n${role.dates}\n${role.bullets}`)
    .join("\n");
  return [profile.targetTitle, roles, education, profile.skills].join("\n");
}

function pickProofs(
  items: { bullet: string; roleId: string; score: number }[],
): { bullet: string; roleId: string; score: number }[] {
  const indexed = items.map((item, index) => ({ ...item, index }));
  const sorted = [...indexed].sort(
    (a, b) => b.score - a.score || b.bullet.length - a.bullet.length || a.index - b.index,
  );
  const picked: typeof indexed = [];
  const counts = new Map<string, number>();
  const contested = new Set(sorted.filter((item) => item.score > 0).map((item) => item.roleId)).size > 1;
  const skipped: typeof indexed = [];
  for (const item of sorted) {
    if (picked.length >= 3) break;
    if (item.score <= 0) {
      skipped.push(item);
      continue;
    }
    const count = counts.get(item.roleId) ?? 0;
    if (contested && count >= 2) {
      skipped.push(item);
      continue;
    }
    picked.push(item);
    counts.set(item.roleId, count + 1);
  }
  for (const item of skipped) {
    if (picked.length >= 3) break;
    if (item.score <= 0 && picked.length > 0) break;
    picked.push(item);
  }
  return picked.sort((a, b) => a.index - b.index);
}

function bulletScore(bullet: string, ids: Set<string>): number {
  const spans = collect(bullet);
  const seen = new Set<string>();
  for (const span of spans) {
    if (ids.has(span.id)) seen.add(span.id);
  }
  return seen.size;
}

function header(profile: Profile): string {
  const name = profile.name.trim() || "Name";
  const bits = [profile.location, profile.email, profile.phone]
    .map((bit) => bit.trim())
    .filter(Boolean);
  return bits.length > 0 ? `${name}\n${bits.join(" | ")}` : name;
}

function educationBlock(profile: Profile): string[] {
  return profile.education
    .map((item) =>
      [item.credential, item.school, item.year]
        .map((part) => part.trim())
        .filter(Boolean)
        .join(", "),
    )
    .filter(Boolean);
}

function skillLine(
  profile: Profile,
  posting: Map<string, Span[]>,
  rejected: ReadonlySet<string>,
): string {
  const skills = splitSkills(profile.skills);
  const ranked = skills.map((skill) => {
    const spans = collect(skill);
    const exact = spans.find(
      (span) => posting.has(span.id) && fold(span.surface) === fold(skill),
    );
    if (exact && !rejected.has(exact.id)) {
      const surface = preferredSurface(posting.get(exact.id) ?? []);
      return { text: surface || skill, rank: 0 };
    }
    const related = spans.some((span) => posting.has(span.id));
    return { text: skill, rank: related ? 1 : 2 };
  });
  const seen = new Set<string>();
  const ordered: string[] = [];
  for (const item of [...ranked].sort((a, b) => a.rank - b.rank)) {
    const key = fold(item.text);
    if (seen.has(key)) continue;
    seen.add(key);
    ordered.push(item.text);
  }
  return ordered.join(", ");
}

function yearAsk(text: string): { n: number; surface: string } | null {
  const folded = fold(text);
  const match = folded.match(/(\d+)\s*\+\s*years/) ?? folded.match(/(\d+)\s+years of/);
  if (!match || match.index === undefined) return null;
  const surface =
    folded.length === text.length
      ? text.slice(match.index, match.index + match[0].length)
      : match[0];
  return { n: Number(match[1]), surface };
}

function cousinNotes(postingText: string, recordText: string, gaps: Gap[]): string[] {
  const notes: string[] = [];
  for (const cousin of COUSINS) {
    const postingHit = cousin.posting.find((form) => hasPhrase(postingText, form));
    const recordHit = cousin.record.find(
      (form) => hasPhrase(recordText, form) && fold(form) !== fold(postingHit ?? ""),
    );
    if (!postingHit || !recordHit) continue;
    const already = gaps.some((gap) => fold(gap.postingSays).includes(fold(postingHit)));
    if (!already) continue;
    notes.push(cousin.note);
  }
  return [...new Set(notes)];
}

export function buildPacket(input: Inputs, rejected: ReadonlySet<string>): Packet {
  const postingText = `${input.job.title}\n${input.job.company}\n${input.job.posting}`;
  const recordText = recordBlob(input.profile);
  const postingSpans = uniqueById(collect(postingText));
  const recordSpans = uniqueById(collect(recordText));

  const swaps: Swap[] = [];
  const gaps: Gap[] = [];
  const coveredIds = new Set<string>();

  for (const [id, spans] of postingSpans) {
    const postingSays = preferredSurface(spans);
    const record = recordSpans.get(id);
    if (!record) {
      gaps.push({
        id,
        postingSays,
        note: `The posting names "${postingSays}". It is not in your record, so the drafts leave it out. Add it only if you did that work.`,
      });
      continue;
    }
    coveredIds.add(id);
    const recordSays = preferredSurface(record);
    if (fold(postingSays) !== fold(recordSays)) {
      swaps.push({
        id,
        name: spans[0]?.name ?? id,
        postingSays,
        recordSays,
      });
    }
  }

  const postingYears = yearAsk(input.job.posting);
  const recordYears = yearAsk(recordText);
  if (postingYears && !recordYears) {
    gaps.push({
      id: "years",
      postingSays: postingYears.surface,
      note: `The posting asks for ${postingYears.surface}. Your record states no year count. Add a number only if you can support it.`,
    });
  } else if (postingYears && recordYears && recordYears.n < postingYears.n) {
    gaps.push({
      id: "years",
      postingSays: postingYears.surface,
      note: `The posting asks for ${postingYears.surface}. Your record supports about ${recordYears.n} years. Do not raise the number.`,
    });
  } else if (postingYears && recordYears) {
    coveredIds.add("years");
  }

  const title = input.profile.targetTitle.trim() || input.job.title.trim() || "the role";
  const echo = [...postingSpans.entries()]
    .filter(([id]) => coveredIds.has(id) && !rejected.has(id))
    .map(([, spans]) => preferredSurface(spans))
    .filter((surface) => surface.length > 2)
    .sort((a, b) => b.length - a.length)
    .filter((surface, index, list) => list.findIndex((item) => fold(item) === fold(surface)) === index)
    .slice(0, 4);

  const summaryCore =
    echo.length > 0
      ? `${title}. Work on the record includes ${joinAnd(echo)}.`
      : `${title}. This draft uses only the roles and skills you entered.`;

  const flatBullets = input.profile.roles.flatMap((role) =>
    splitLines(role.bullets).map((bullet) => ({
      bullet,
      roleId: role.id,
      score: bulletScore(bullet, coveredIds),
    })),
  );
  const proofBullets = pickProofs(flatBullets);
  const proofIds = new Set(collect(proofBullets.map((item) => item.bullet).join("\n")).map((span) => span.id));
  const letterEcho = [...postingSpans.entries()]
    .filter(([id]) => proofIds.has(id) && coveredIds.has(id) && !rejected.has(id))
    .map(([, spans]) => preferredSurface(spans))
    .filter((surface) => surface.length > 2)
    .filter((surface, index, list) => list.findIndex((item) => fold(item) === fold(surface)) === index)
    .sort((a, b) => b.length - a.length)
    .slice(0, 3);

  const experience = input.profile.roles
    .map((role) => {
      const lines = splitLines(role.bullets)
        .map((bullet) => ({ raw: bullet, score: bulletScore(bullet, coveredIds) }))
        .sort((a, b) => b.score - a.score);
      const cleaned = lines
        .slice(0, 6)
        .map((item) => cleanBullet(item.raw))
        .filter(Boolean)
        .map((item) => `- ${item.replace(/\.$/, "")}`);
      if (cleaned.length === 0 && !role.title.trim() && !role.org.trim()) return "";
      const head = [role.title.trim(), [role.org.trim(), role.dates.trim()].filter(Boolean).join(" | ")]
        .filter(Boolean)
        .join("\n");
      return [head, ...cleaned].filter(Boolean).join("\n");
    })
    .filter(Boolean);

  const heldBack = input.profile.roles.reduce((sum, role) => {
    const count = splitLines(role.bullets).length;
    return sum + Math.max(0, count - 6);
  }, 0);

  const skills = skillLine(input.profile, postingSpans, rejected);
  const schools = educationBlock(input.profile);

  const resume = scrub(
    [
      header(input.profile),
      "",
      "SUMMARY",
      summaryCore,
      "",
      "EXPERIENCE",
      experience.join("\n\n") || "Add a role in your record. This draft does not invent employment.",
      "",
      "EDUCATION",
      schools.join("\n") || "Add a school only if it is yours.",
      "",
      "SKILLS",
      skills || "Add skills you can defend in an interview.",
    ].join("\n"),
  );

  const company = input.job.company.trim() || "your organization";
  const roleTitle = input.job.title.trim() || "the open role";
  const proofs = proofBullets
    .map((item) => asProof(item.bullet))
    .filter(Boolean);
  const ask =
    letterEcho.length > 0
      ? `The posting asks for ${joinAnd(letterEcho)}.`
      : "The examples below use my words for the work.";
  const proof =
    proofs.length > 0 ? proofs.join(" ") : "The experience section is the proof, once you add it.";
  const bridge = input.careerChange && input.bridge.trim() ? scrub(input.bridge.trim()) : "";
  const reachBits = [input.profile.phone.trim(), input.profile.email.trim()].filter(Boolean);
  const reach = reachBits.length > 0 ? ` You can reach me at ${reachBits.join(" or ")}.` : "";

  const letterParts = [
    `I am applying for the ${roleTitle} role at ${company}.`,
    "",
    `${ask} ${proof}`,
    "",
  ];
  if (bridge) {
    letterParts.push(bridge, "");
  }
  letterParts.push(
    `I can explain any line above.${reach}`,
    "",
    "Sincerely,",
    input.profile.name.trim() || "Applicant",
  );
  const letter = scrub(letterParts.join("\n"));

  const issues: Issue[] = [];
  if (heldBack > 0) {
    issues.push({
      severity: "look",
      text: `${heldBack} bullet${heldBack === 1 ? "" : "s"} stayed in the record so the resume would not run long.`,
    });
  }
  if (input.careerChange && !input.bridge.trim()) {
    issues.push({
      severity: "look",
      text: "Career-change mode is on, but the bridge is empty. Write that link in your own words. Plainline will not invent it.",
    });
  }
  if (input.careerChange && input.bridge.trim()) {
    issues.push({
      severity: "look",
      text: "The career-change bridge is your text. Confirm every claim before you send it.",
    });
  }

  for (const note of cousinNotes(postingText, recordText, gaps)) {
    issues.push({ severity: "look", text: note });
  }

  const draft = inspectDraft(resume, letter);
  const covered = coveredIds.size;
  const total = covered + gaps.length;
  const score = total === 0 ? 0 : Math.round((100 * covered) / total);

  return {
    resume,
    letter,
    score,
    swaps,
    gaps,
    issues: [...issues, ...draft.issues],
    checks: draft.checks,
    resumeWords: draft.resumeWords,
    letterWords: draft.letterWords,
    covered,
    total,
  };
}

export function inspectDraft(resume: string, letter: string): {
  issues: Issue[];
  checks: Check[];
  resumeWords: number;
  letterWords: number;
} {
  const issues = [...languageIssues(resume, "Resume"), ...languageIssues(letter, "Letter")];
  if (/\n- .*\b(I|me|my|mine)\b/.test(resume)) {
    issues.push({
      severity: "look",
      text: "A resume bullet still uses I, me, or my.",
    });
  }
  const openers = [...resume.matchAll(/^- (\S+)/gm)].map((match) => fold(match[1] ?? ""));
  const counts = new Map<string, number>();
  for (const opener of openers) counts.set(opener, (counts.get(opener) ?? 0) + 1);
  for (const [opener, count] of counts) {
    if (count >= 3) {
      issues.push({
        severity: "look",
        text: `${count} bullets start with "${opener}". Vary the verb if the work differed.`,
      });
    }
  }
  for (const sentence of sentences(letter)) {
    if (words(sentence) > 40) {
      issues.push({ severity: "look", text: "A letter sentence runs past 40 words. Split it." });
      break;
    }
  }
  const checks: Check[] = [
    { ok: Boolean(resume.split("\n")[0]?.trim()), label: "Name is on the first line" },
    { ok: /@/.test(resume), label: "Email appears in the resume" },
    { ok: hasPhone(resume), label: "A phone number appears in the resume" },
    { ok: resume.includes("\nEXPERIENCE\n"), label: "Experience uses a standard heading" },
    { ok: resume.includes("\nEDUCATION\n"), label: "Education uses a standard heading" },
    { ok: resume.includes("\nSKILLS\n"), label: "Skills uses a standard heading" },
    { ok: !/\t/.test(resume + letter), label: "No tab stops that scramble reading order" },
    { ok: !/[\u2500-\u257F]/.test(resume + letter), label: "No box-drawing or table characters" },
    { ok: !/\p{Extended_Pictographic}/u.test(resume + letter), label: "No emoji" },
    { ok: !/[\u2014\u2013]/.test(resume + letter), label: "No em dashes or en dashes" },
    { ok: words(letter) <= 400, label: "Letter stays at or under 400 words" },
    { ok: words(resume) <= 750, label: "Resume stays at or under 750 words" },
  ];
  return { issues, checks, resumeWords: words(resume), letterWords: words(letter) };
}
