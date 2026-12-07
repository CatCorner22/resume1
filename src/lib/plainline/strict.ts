import { splitLines, splitSkills } from "./text.ts";
import type { Education, Profile, Role } from "./types.ts";

export type SpanRead = {
  startYear: string;
  endYear: string;
  open: boolean;
  ambiguous: boolean;
};

export type StrictFinding = {
  severity: "fix" | "look";
  text: string;
};

const OPEN = /\b(?:present|current|now|ongoing)\b/i;

function normalize(value: string): string {
  return value
    .replace(/[‘’‚‛]/g, "'")
    .replace(/[“”„‟]/g, '"')
    .replace(/[‐‑‒–—―−]/g, "-")
    .replace(/\s+/g, " ")
    .trim();
}

function sameText(left: string, right: string): boolean {
  return normalize(left) === normalize(right);
}

export function readSpan(dates: string): SpanRead {
  const years = dates.match(/\b(?:19|20)\d{2}\b/g) ?? [];
  const open = OPEN.test(dates);
  return {
    startYear: years[0] ?? "",
    endYear: years[1] ?? "",
    open,
    ambiguous: open && years.length >= 2,
  };
}

function endKey(span: SpanRead): string {
  if (span.ambiguous) return `mixed:${span.endYear}`;
  if (span.open) return "";
  return span.endYear;
}

function roleLabel(index: number, role: Role): string {
  const name = [role.title.trim(), role.org.trim()].filter(Boolean).join(", ");
  return name ? `Role ${index + 1} (${name})` : `Role ${index + 1}`;
}

function blankRole(role: Role): boolean {
  return !role.title.trim() && !role.org.trim() && !role.dates.trim() && !role.bullets.trim();
}

function skillFindings(skills: string): StrictFinding[] {
  const findings: StrictFinding[] = [];
  const seen = new Map<string, string[]>();
  const exact = new Map<string, number>();
  for (const skill of splitSkills(skills)) {
    const key = normalize(skill).toLowerCase();
    const forms = seen.get(key) ?? [];
    if (!forms.some((form) => form === skill)) forms.push(skill);
    seen.set(key, forms);
    exact.set(normalize(skill), (exact.get(normalize(skill)) ?? 0) + 1);
  }
  for (const forms of seen.values()) {
    if (forms.length > 1) {
      findings.push({
        severity: "look",
        text: `${forms.join(" and ")} are the same skill apart from case. A strict reader does not treat them as one. Keep a single spelling.`,
      });
    }
  }
  for (const [skill, count] of exact) {
    if (count > 1) {
      findings.push({
        severity: "look",
        text: `${skill} is listed ${count} times. A strict reader keeps one.`,
      });
    }
  }
  return findings;
}

function schoolFindings(education: Education[]): StrictFinding[] {
  const findings: StrictFinding[] = [];
  education.forEach((item, index) => {
    if (!item.credential.trim() && !item.school.trim() && !item.year.trim()) return;
    const label = `School ${index + 1}`;
    if (!item.school.trim() || !item.credential.trim()) {
      findings.push({
        severity: "look",
        text: `${label} is missing a school or a degree. A strict reader pairs education on the institution, the degree, and the years.`,
      });
    }
    if (!item.year.trim()) {
      findings.push({
        severity: "look",
        text: `${label} has no year. A strict reader will not pair it with a dated school line.`,
      });
    }
  });
  return findings;
}

export function strictRead(profile: Profile): StrictFinding[] {
  const findings: StrictFinding[] = [];
  const groups = new Map<string, number[]>();

  profile.roles.forEach((role, index) => {
    if (blankRole(role)) return;
    const label = roleLabel(index, role);
    if (!role.title.trim() || !role.org.trim()) {
      findings.push({
        severity: "fix",
        text: `${label} is missing a title or an organization. Bullets under it do not attach to a job.`,
      });
    }
    const span = readSpan(role.dates);
    if (!span.startYear) {
      findings.push({
        severity: "fix",
        text: `${label} has no start year. A strict reader will not pair this job, so none of its bullets count.`,
      });
    } else if (span.ambiguous) {
      findings.push({
        severity: "fix",
        text: `${label} says the role is open and also ends in ${span.endYear}. Keep Present or keep the end year. A strict reader treats those as different jobs.`,
      });
    } else if (!span.open && !span.endYear) {
      findings.push({
        severity: "look",
        text: `${label} has only ${span.startYear}. Write the end year, or Present if the role is open. Do not replace Present with this year.`,
      });
    }
    const pieces = role.bullets.split("\n");
    if (pieces.some((line) => line.trim()) && pieces.some((line) => !line.trim())) {
      findings.push({
        severity: "look",
        text: `${label} has a blank line among the bullets. A strict reader compares bullets by position, so a blank line shifts every line under it.`,
      });
    }
    for (const line of splitLines(role.bullets)) {
      if (/^[-*•▪–—]+$/.test(line)) {
        findings.push({
          severity: "fix",
          text: `${label} has a bullet mark with no words. Delete it so the next line does not move.`,
        });
        break;
      }
    }
    if (!role.title.trim() || !role.org.trim() || !span.startYear || span.ambiguous) return;
    const key = [
      normalize(role.org).toLowerCase(),
      normalize(role.title).toLowerCase(),
      span.startYear,
      endKey(span),
    ].join("|");
    const prior = groups.get(key) ?? [];
    prior.push(index);
    groups.set(key, prior);
  });

  for (const indexes of groups.values()) {
    if (indexes.length < 2) continue;
    const clusters: number[][] = [];
    for (const index of indexes) {
      const role = profile.roles[index] as Role;
      const cluster = clusters.find((items) => {
        const other = profile.roles[items[0] as number] as Role;
        return sameText(role.title, other.title) && sameText(role.org, other.org);
      });
      if (cluster) cluster.push(index);
      else clusters.push([index]);
    }
    for (const cluster of clusters) {
      if (cluster.length < 2) continue;
      const labels = cluster.map((index) => roleLabel(index, profile.roles[index] as Role));
      findings.push({
        severity: "fix",
        text: `${labels.join(" and ")} share an organization, a title, and years. A strict reader may attach the first set of bullets to the second job. Change a title or a year.`,
      });
    }
    if (clusters.length > 1) {
      const labels = indexes.map((index) => roleLabel(index, profile.roles[index] as Role));
      findings.push({
        severity: "look",
        text: `${labels.join(" and ")} differ only by capitalization. A strict reader will not treat them as the same job.`,
      });
    }
  }

  return [...findings, ...skillFindings(profile.skills), ...schoolFindings(profile.education)];
}
