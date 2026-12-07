import type { Issue } from "./types.ts";

export function fold(input: string): string {
  return input
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2014/g, "-")
    .replace(/\u2013/g, "-")
    .toLowerCase();
}

export function escapeReg(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function phrasePattern(phrase: string): RegExp {
  return new RegExp(
    `(?<![\\p{L}\\p{N}])${escapeReg(phrase)}(?![\\p{L}\\p{N}])`,
    "iu",
  );
}

export function hasPhrase(text: string, phrase: string): boolean {
  return phrasePattern(phrase).test(fold(text));
}

export type SurfaceHit = {
  start: number;
  end: number;
  surface: string;
};

export function findSurfaces(original: string, phrase: string): SurfaceHit[] {
  const folded = fold(original);
  const source = folded.length === original.length ? folded : original;
  const flags = folded.length === original.length ? "gu" : "giu";
  const re = new RegExp(
    `(?<![\\p{L}\\p{N}])${escapeReg(phrase)}(?![\\p{L}\\p{N}])`,
    flags,
  );
  const hits: SurfaceHit[] = [];
  for (const match of source.matchAll(re)) {
    const start = match.index ?? 0;
    const end = start + match[0].length;
    const surface =
      folded.length === original.length ? original.slice(start, end) : match[0];
    hits.push({ start, end, surface });
  }
  return hits;
}

export function hasPhone(text: string): boolean {
  return (
    /\(\d{3}\)\s*\d{3}[-.\s]\d{4}/.test(text) ||
    /(?<!\d)\d{3}[-.\s]\d{3}[-.\s]\d{4}(?!\d)/.test(text) ||
    /(?<!\d)\d{10}(?!\d)/.test(text)
  );
}

export function words(text: string): number {
  const parts = text.trim().split(/\s+/).filter(Boolean);
  return parts.length;
}

export function tidy(text: string): string {
  return text
    .replace(/[ \t]+\n/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\s+([,.;:])/g, "$1")
    .replace(/,\s*,+/g, ",")
    .replace(/\(\s*\)/g, "")
    .replace(/[ ]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]+$/gm, "")
    .trim();
}

const AUTO: [RegExp, string][] = [
  [/\u2014/g, ", "],
  [/\u2013/g, "-"],
  [/\u2026/g, "..."],
  [/[\u2018\u2019]/g, "'"],
  [/[\u201C\u201D]/g, '"'],
  [/\bin order to\b/gi, "to"],
  [/\bdue to the fact that\b/gi, "because"],
  [/\bat this point in time\b/gi, "now"],
  [/\bin the event that\b/gi, "if"],
  [/\butilizing\b/gi, "using"],
  [/\butilized\b/gi, "used"],
  [/\butilize\b/gi, "use"],
  [/\butilisation\b/gi, "use"],
  [/\butilization\b/gi, "use"],
  [/\bdelve into\b/gi, "examine"],
  [/\bdelves\b/gi, "looks"],
  [/\bdelve\b/gi, "look"],
  [/\btapestry\b/gi, "mix"],
  [/\bleveraging\b/gi, "using"],
  [/\bleveraged\b/gi, "used"],
  [/\bleverage(?!\s+ratio)\b/gi, "use"],
  [/\bcutting-edge\b/gi, "current"],
  [/\bstate-of-the-art\b/gi, "current"],
  [/\bi am writing to express my interest in\b/gi, "I am applying for"],
  [/\bi am excited to\b/gi, "I want to"],
  [/\bi'm excited to\b/gi, "I want to"],
  [/\bi am thrilled to\b/gi, "I will"],
  [/\bin today's fast-paced(?: world)?\b/gi, ""],
  [/\bit is important to note that\b/gi, ""],
  [/\bfurthermore,?\s*/gi, ""],
  [/\bmoreover,?\s*/gi, ""],
  [/\bin conclusion,?\s*/gi, ""],
  [/\bproven track record\b/gi, "record"],
  [/\bteam player\b/gi, ""],
  [/\bhit the ground running\b/gi, "start soon"],
  [/\bthink outside the box\b/gi, ""],
  [/\bas an ai\b/gi, ""],
  [/\bsynergy\b/gi, "joint work"],
  [/\bsynergies\b/gi, "joint work"],
  [/\bpassionate about\b/gi, "focused on"],
  [/\bresults-driven\b/gi, ""],
  [/\bworld-class\b/gi, ""],
  [/\bgame-changer\b/gi, ""],
  [/\bgo-getter\b/gi, ""],
];

const LOOK: RegExp[] = [
  /\brobust\b/i,
  /\bseamless(?:ly)?\b/i,
  /\bholistic\b/i,
  /\bpivotal\b/i,
  /\bmeticulous(?:ly)?\b/i,
  /\bmyriad\b/i,
  /\bplethora\b/i,
  /\bbespoke\b/i,
  /\bshowcase\b/i,
  /\bspearhead/i,
  /\bfoster\b/i,
  /\bunlock\b/i,
  /\brealm\b/i,
  /\bunderscore/i,
  /\bnestled\b/i,
  /\bnot only\b/i,
  /\bbut also\b/i,
  /\bdynamic\b/i,
  /\bleverage\b/i,
];

const WEAK: [RegExp, string][] = [
  [/^[\-*\u2022]\s+/, ""],
  [/^i was responsible for\s+/i, ""],
  [/^responsible for\s+/i, ""],
  [/^duties included\s+/i, ""],
  [/^tasked with\s+/i, ""],
  [/^helped (?:to\s+)?/i, "Supported "],
  [/^assisted (?:with|in)\s+/i, "Supported "],
  [/^worked on\s+/i, ""],
  [/^i\s+/i, ""],
];

export function scrub(text: string): string {
  let next = text;
  for (const [pattern, replacement] of AUTO) {
    next = next.replace(pattern, replacement);
  }
  next = tidy(next);
  next = next.replace(/\bi want to\s+i\b/gi, "I");
  return tidy(next);
}

export function cleanBullet(raw: string): string {
  let text = raw.trim();
  for (const [pattern, replacement] of WEAK) {
    if (pattern.test(text)) {
      text = text.replace(pattern, replacement).trim();
    }
  }
  text = scrub(text);
  if (!text) return "";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function splitLines(text: string): string[] {
  return text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function splitSkills(text: string): string[] {
  return text
    .split(/[,;\n]/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function joinAnd(items: string[]): string {
  if (items.length === 0) return "";
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} and ${items[1]}`;
  return `${items.slice(0, -1).join(", ")}, and ${items[items.length - 1]}`;
}

const ACTION = new Set([
  "advised",
  "analyzed",
  "analysed",
  "answered",
  "audited",
  "automated",
  "balanced",
  "booked",
  "built",
  "calculated",
  "cleared",
  "closed",
  "coached",
  "collected",
  "compiled",
  "completed",
  "configured",
  "coordinated",
  "created",
  "cut",
  "delivered",
  "designed",
  "developed",
  "did",
  "directed",
  "documented",
  "drafted",
  "edited",
  "established",
  "filed",
  "fixed",
  "forecast",
  "forecasted",
  "generated",
  "handled",
  "hired",
  "identified",
  "implemented",
  "improved",
  "increased",
  "investigated",
  "issued",
  "kept",
  "launched",
  "led",
  "made",
  "maintained",
  "managed",
  "matched",
  "mentored",
  "met",
  "migrated",
  "monitored",
  "negotiated",
  "opened",
  "owned",
  "paid",
  "posted",
  "prepared",
  "presented",
  "processed",
  "produced",
  "published",
  "ran",
  "reconciled",
  "reduced",
  "reported",
  "represented",
  "researched",
  "resolved",
  "reviewed",
  "saved",
  "scheduled",
  "served",
  "set",
  "shipped",
  "supervised",
  "supported",
  "taught",
  "tested",
  "tracked",
  "trained",
  "updated",
  "won",
  "wrote",
]);

export function asProof(bullet: string): string {
  const clean = cleanBullet(bullet).replace(/[.!?]+$/, "");
  if (!clean) return "";
  if (/^i\b/i.test(clean)) return `${clean}.`;
  const first = clean.split(/\s+/)[0] ?? "";
  if (ACTION.has(first.toLowerCase())) {
    return `I ${clean.charAt(0).toLowerCase()}${clean.slice(1)}.`;
  }
  return `${clean}.`;
}

export function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function languageIssues(text: string, where: string): Issue[] {
  const issues: Issue[] = [];
  const rules: [RegExp, string][] = [
    [/\b(could|should|would|must)\s+of\b/i, `${where}: use "have", not "of".`],
    [/\balot\b/i, `${where}: write "a lot" as two words.`],
    [/\birregardless\b/i, `${where}: use "regardless".`],
    [/\bper say\b/i, `${where}: the phrase is "per se".`],
    [/\bone in the same\b/i, `${where}: the phrase is "one and the same".`],
    [/\bits\s+(?:a|an|the|important|clear|time)\b/i, `${where}: this "its" may need an apostrophe ("it's").`],
    [/\bit's\s+(?:own|role|job|name|purpose)\b/i, `${where}: this "it's" may need to be "its".`],
    [/\bthere\s+(?:skills|experience|record|work|duties)\b/i, `${where}: "there" may need to be "their".`],
    [/\byour\s+the\b/i, `${where}: check "your the".`],
    [/\b(the|a|an|to|and|of|in|for|on)\s+\1\b/i, `${where}: a word is repeated.`],
  ];
  for (const [pattern, message] of rules) {
    if (pattern.test(text)) issues.push({ severity: "look", text: message });
  }
  if (/[\u2014\u2013]/.test(text)) {
    issues.push({
      severity: "fix",
      text: `${where}: a dash that reads like an AI tell is still in the text. Scrub will replace it.`,
    });
  }
  for (const pattern of LOOK) {
    if (pattern.test(text)) {
      issues.push({
        severity: "look",
        text: `${where}: "${text.match(pattern)?.[0]}" is a stock phrase. Say the concrete thing instead.`,
      });
    }
  }
  return issues;
}
