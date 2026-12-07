import { fold, hasPhone } from "./text.ts";

export type ParsedRole = {
  title: string;
  org: string;
  dates: string;
  bullets: string;
};

export type ParsedSchool = {
  credential: string;
  school: string;
  year: string;
};

export type ParseResult = {
  ok: boolean;
  name: string;
  email: string;
  phone: string;
  location: string;
  targetTitle: string;
  skills: string;
  roles: ParsedRole[];
  education: ParsedSchool[];
  notes: string[];
};

const SECTION: Record<string, "experience" | "education" | "skills" | "summary" | "skip"> = {
  experience: "experience",
  "work experience": "experience",
  "professional experience": "experience",
  "employment history": "experience",
  employment: "experience",
  "work history": "experience",
  education: "education",
  skills: "skills",
  "technical skills": "skills",
  "core competencies": "skills",
  competencies: "skills",
  summary: "summary",
  profile: "summary",
  objective: "summary",
  projects: "skip",
  certifications: "skip",
  awards: "skip",
};

const MONTH_NAME = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?";
const YEAR = "(?:19|20)\\d{2}";
const NUM_MONTH = "(?:0?[1-9]|1[0-2])\\/";
const DATE = new RegExp(
  `(?:${MONTH_NAME}\\s+|${NUM_MONTH})?${YEAR}\\s*(?:-|–|—|to)\\s*(?:${MONTH_NAME}\\s+|${NUM_MONTH})?(?:${YEAR}|present|current|now)`,
  "i",
);

const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

const PHONE =
  /\(\d{3}\)\s*\d{3}[-.\s]\d{4}|(?<!\d)\d{3}[-.\s]\d{3}[-.\s]\d{4}(?!\d)|(?<!\d)\d{10}(?!\d)/;

function empty(notes: string[]): ParseResult {
  return {
    ok: false,
    name: "",
    email: "",
    phone: "",
    location: "",
    targetTitle: "",
    skills: "",
    roles: [],
    education: [],
    notes,
  };
}

function headingOf(line: string): "experience" | "education" | "skills" | "summary" | "skip" | null {
  const key = fold(line).replace(/[:.]+$/, "").trim();
  return SECTION[key] ?? null;
}

function isBullet(line: string): boolean {
  return /^(?:[-*•▪]|\u2013)\s+\S/.test(line);
}

function stripBullet(line: string): string {
  return line.replace(/^(?:[-*•▪]|\u2013)\s+/, "").trim();
}

function hasDate(line: string): boolean {
  return DATE.test(line);
}

function extractDate(line: string): string {
  return line.match(DATE)?.[0]?.replace(/\s+/g, " ").trim() ?? "";
}

function linesOf(text: string): string[] {
  return text
    .replace(/\r/g, "")
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !/^[-_=]{3,}$/.test(line));
}

function contactBits(line: string): { email: string; phone: string; rest: string[] } {
  const email = line.match(EMAIL)?.[0] ?? "";
  const phone = hasPhone(line) ? (line.match(PHONE)?.[0] ?? "") : "";
  const rest = line
    .split(/\s*[|•·]\s*/)
    .map((part) => part.trim())
    .filter((part) => part && part !== email && part !== phone && !EMAIL.test(part) && !hasPhone(part));
  return { email, phone, rest };
}

function parsePreamble(lines: string[], notes: string[]): Pick<
  ParseResult,
  "name" | "email" | "phone" | "location" | "targetTitle"
> {
  let name = "";
  let email = "";
  let phone = "";
  let location = "";
  let targetTitle = "";
  for (const line of lines) {
    const bits = contactBits(line);
    if (bits.email && !email) email = bits.email;
    else if (bits.email) notes.push("More than one email was on the page. The first one was kept.");
    if (bits.phone && !phone) phone = bits.phone;
    if (!name && !bits.email && !bits.phone && !hasDate(line) && words(line) <= 6 && !/[.!?]$/.test(line)) {
      name = line;
      continue;
    }
    if (bits.rest.length === 1 && !location && (bits.email || bits.phone)) {
      location = bits.rest[0] ?? "";
      continue;
    }
    if (!targetTitle && !bits.email && !bits.phone && words(line) <= 8 && !/[.!?]$/.test(line)) {
      targetTitle = line;
    }
  }
  return { name, email, phone, location, targetTitle };
}

function words(line: string): number {
  return line.split(/\s+/).filter(Boolean).length;
}

function parseRoles(lines: string[], notes: string[]): ParsedRole[] {
  const roles: ParsedRole[] = [];
  let title = "";
  let org = "";
  let current: ParsedRole | null = null;

  function flush() {
    if (!current) return;
    if (current.title || current.org || current.bullets) roles.push(current);
    current = null;
    title = "";
    org = "";
  }

  function open(nextTitle: string, nextOrg: string, dates: string) {
    flush();
    current = { title: nextTitle.trim(), org: nextOrg.trim(), dates: dates.trim(), bullets: "" };
  }

  for (const line of lines) {
    if (isBullet(line)) {
      if (!current) open(title, org, "");
      const bullet = stripBullet(line);
      current = current as ParsedRole;
      current.bullets = current.bullets ? `${current.bullets}\n${bullet}` : bullet;
      title = "";
      org = "";
      continue;
    }
    if (hasDate(line)) {
      const parts = line.split(/\s*[|]\s*/).map((part) => part.trim()).filter(Boolean);
      const dates = extractDate(line);
      if (parts.length >= 3) {
        open(parts[0] ?? "", parts[1] ?? "", parts.slice(2).join(" | "));
      } else if (parts.length === 2) {
        const datePart = parts.find((part) => hasDate(part)) ?? dates;
        const other = parts.find((part) => part !== datePart) ?? "";
        open(title, other || org, datePart);
      } else {
        const bare = line.replace(DATE, "").trim();
        if (bare) open(bare, org, dates);
        else open(title, org, dates);
      }
      continue;
    }
    const parts = line.split(/\s*[|]\s*/).map((part) => part.trim()).filter(Boolean);
    if (parts.length === 2 && words(line) <= 14) {
      open(parts[0] ?? "", parts[1] ?? "", "");
      continue;
    }
    if (!title) title = line;
    else if (!org) org = line;
    else {
      open(title, org, "");
      title = line;
    }
  }
  flush();
  if (roles.length === 0) notes.push("No role could be read from the experience section.");
  for (const role of roles) {
    if (role.title && !role.org) {
      notes.push(`"${role.title}" has no separate organization. It was not split.`);
    }
  }
  return roles;
}

function yearToken(line: string): string {
  const range = line.match(/(?:19|20)\d{2}\s*(?:-|–|—|to)\s*(?:19|20)\d{2}/i)?.[0] ?? "";
  if (range) return range.replace(/\s+/g, " ").trim();
  return line.match(/\b(?:19|20)\d{2}\b/)?.[0] ?? "";
}

function parseSchools(lines: string[], notes: string[]): ParsedSchool[] {
  const schools: ParsedSchool[] = [];
  let held = "";
  for (const line of lines) {
    const year = yearToken(line);
    if (!year && /bachelor|master|associate|doctor|ph\.?d|b\.s|b\.a|m\.s|m\.a|mba|j\.d|certificate/i.test(line)) {
      if (held) schools.push({ credential: held, school: "", year: "" });
      held = line;
      continue;
    }
    const body = year ? line.replace(year, "").replace(/[,\s]+$/, "").trim() : line;
    const parts = body.split(",").map((part) => part.trim()).filter(Boolean);
    if (held && year) {
      schools.push({ credential: held, school: parts.join(", "), year });
      held = "";
      continue;
    }
    if (parts.length >= 2) {
      schools.push({
        credential: parts[0] ?? "",
        school: parts.slice(1).join(", "),
        year,
      });
    } else if (body || year) {
      schools.push({ credential: body, school: "", year });
      notes.push(`A school line was not split: "${line}".`);
    }
  }
  if (held) schools.push({ credential: held, school: "", year: "" });
  return schools;
}

function parseSkills(lines: string[]): string {
  const parts = lines
    .flatMap((line) => stripBullet(line).split(/[,;•]/))
    .map((part) => part.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const kept: string[] = [];
  for (const part of parts) {
    const key = fold(part);
    if (seen.has(key)) continue;
    seen.add(key);
    kept.push(part);
  }
  return kept.join(", ");
}

function fromSections(groups: Map<string, string[]>, notes: string[]): ParseResult {
  const preamble = parsePreamble(groups.get("preamble") ?? [], notes);
  if ((groups.get("summary") ?? []).length > 0) {
    notes.push("The summary was not copied. A summary is not a job, a skill, or a school.");
  }
  if ((groups.get("skip") ?? []).length > 0) {
    notes.push("Projects, certifications, or awards were left out. Add that work as a role only if you want it treated as employment.");
  }
  if (!groups.has("experience")) notes.push("No experience heading was found, so no roles were created.");
  const roles = groups.has("experience") ? parseRoles(groups.get("experience") ?? [], notes) : [];
  const education = groups.has("education") ? parseSchools(groups.get("education") ?? [], notes) : [];
  const skills = groups.has("skills") ? parseSkills(groups.get("skills") ?? []) : "";
  if (/\t/.test([...groups.values()].flat().join("\n"))) {
    notes.push("Tab stops were found. A multi-column resume often reads in the wrong order. Paste a single column.");
  }
  const ok = Boolean(preamble.name || preamble.email || roles.length || education.length || skills);
  return { ok, ...preamble, skills, roles, education, notes };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function textOf(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function fromPlainlineJson(value: unknown): ParseResult | null {
  const root = asRecord(value);
  if (!root) return null;
  const candidate = asRecord(root.candidate) ?? root;
  const rolesRaw = candidate.roles;
  const schoolsRaw = candidate.education;
  if (!Array.isArray(rolesRaw) && !textOf(candidate.name) && !textOf(candidate.email)) return null;
  const notes = ["Read from JSON fields. Nothing was inferred from the draft text."];
  const roles: ParsedRole[] = [];
  if (Array.isArray(rolesRaw)) {
    for (const item of rolesRaw) {
      const row = asRecord(item);
      if (!row) continue;
      const bullets = Array.isArray(row.bullets)
        ? row.bullets.map((bullet) => textOf(bullet)).filter(Boolean).join("\n")
        : textOf(row.bullets);
      const title = textOf(row.title);
      const org = textOf(row.org);
      if (!title && !org && !bullets) continue;
      roles.push({ title, org, dates: textOf(row.dates), bullets });
    }
  }
  const education: ParsedSchool[] = [];
  if (Array.isArray(schoolsRaw)) {
    for (const item of schoolsRaw) {
      const row = asRecord(item);
      if (!row) continue;
      const credential = textOf(row.credential);
      const school = textOf(row.school);
      const year = textOf(row.year);
      if (!credential && !school && !year) continue;
      education.push({ credential, school, year });
    }
  }
  const skillRaw = candidate.skills;
  const skills = Array.isArray(skillRaw)
    ? skillRaw.map((item) => textOf(item)).filter(Boolean).join(", ")
    : textOf(skillRaw);
  const name = textOf(candidate.name);
  const email = textOf(candidate.email);
  return {
    ok: Boolean(name || email || roles.length || education.length || skills),
    name,
    email,
    phone: textOf(candidate.phone),
    location: textOf(candidate.location),
    targetTitle: textOf(candidate.targetTitle),
    skills,
    roles,
    education,
    notes,
  };
}

export function parseResume(source: string): ParseResult {
  const text = source.trim();
  if (!text) return empty(["Paste a resume first."]);
  if (text.startsWith("{") || text.startsWith("[")) {
    try {
      const parsed = fromPlainlineJson(JSON.parse(text));
      if (parsed) return parsed;
      return empty(["That JSON has no name, email, or roles to read."]);
    } catch {
      return empty(["That text starts like JSON but is not valid JSON."]);
    }
  }
  const notes: string[] = [];
  const groups = new Map<string, string[]>();
  let section = "preamble";
  for (const line of linesOf(text)) {
    const heading = headingOf(line);
    if (heading) {
      section = heading === "skip" ? "skip" : heading;
      if (!groups.has(section)) groups.set(section, []);
      continue;
    }
    const bucket = groups.get(section) ?? [];
    bucket.push(line);
    groups.set(section, bucket);
  }
  return fromSections(groups, notes);
}
