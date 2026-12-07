import { fold } from "./text.ts";

export const TRACKER_STATUSES = [
  "Researching",
  "Applied",
  "Screening",
  "Interview",
  "Offer",
  "Rejected",
  "Withdrawn",
] as const;

export type TrackerStatus = (typeof TRACKER_STATUSES)[number];

export type TrackedJob = {
  id: string;
  company: string;
  title: string;
  url: string;
  dateApplied: string;
  status: TrackerStatus;
  /** True when the paste named a status. Omitted status must not reset a card. */
  statusProvided?: boolean;
  round: string;
  matchScore: number | null;
  keywords: string;
  followUp: string;
  materials: string;
  notes: string;
  posting: string;
  resumeText: string;
  letterText: string;
  updatedAt: string;
};

export const CHATGPT_TRACKER_PROMPT = `Turn only the jobs I give you into one JSON object. Do not invent a company, a role, a date, a status, or a score. Unknown fields are "" or null.

{
  "format": "plainline.tracker",
  "version": 1,
  "applications": [
    {
      "company": "",
      "title": "",
      "url": "",
      "dateApplied": "",
      "status": "Researching",
      "round": "",
      "matchScore": null,
      "keywords": "",
      "followUp": "",
      "materials": "",
      "notes": "",
      "posting": ""
    }
  ]
}

status is one of: Researching, Applied, Screening, Interview, Offer, Rejected, Withdrawn.
Use YYYY-MM-DD when the day is known.`;

const STATUS_ALIAS: Record<string, TrackerStatus> = {
  researching: "Researching",
  research: "Researching",
  saved: "Researching",
  found_saved: "Researching",
  "found saved": "Researching",
  modifying: "Researching",
  applied: "Applied",
  application: "Applied",
  screening: "Screening",
  screen: "Screening",
  phone: "Screening",
  "phone screen": "Screening",
  interview: "Interview",
  interviewing: "Interview",
  "interview (round)": "Interview",
  offer: "Offer",
  rejected: "Rejected",
  rejection: "Rejected",
  withdrawn: "Withdrawn",
  withdrew: "Withdrawn",
};

export function blankJob(partial: Partial<TrackedJob> = {}): TrackedJob {
  return {
    id: partial.id || crypto.randomUUID(),
    company: partial.company ?? "",
    title: partial.title ?? "",
    url: partial.url ?? "",
    dateApplied: partial.dateApplied ?? "",
    status: partial.status ?? "Researching",
    statusProvided: partial.statusProvided,
    round: partial.round ?? "",
    matchScore: partial.matchScore ?? null,
    keywords: partial.keywords ?? "",
    followUp: partial.followUp ?? "",
    materials: partial.materials ?? "",
    notes: partial.notes ?? "",
    posting: partial.posting ?? "",
    resumeText: partial.resumeText ?? "",
    letterText: partial.letterText ?? "",
    updatedAt: partial.updatedAt || new Date().toISOString(),
  };
}

export function trackerFileName(): string {
  return "plainline-tracker.json";
}

export function trackerDocument(jobs: TrackedJob[]) {
  return {
    format: "plainline.tracker" as const,
    version: 1 as const,
    applications: jobs.map((job) => ({
      id: job.id,
      company: job.company,
      title: job.title,
      url: job.url,
      dateApplied: job.dateApplied,
      status: job.status,
      round: job.round,
      matchScore: job.matchScore,
      keywords: job.keywords,
      followUp: job.followUp,
      materials: job.materials,
      notes: job.notes,
      posting: job.posting,
      resumeText: job.resumeText,
      letterText: job.letterText,
    })),
  };
}

function asText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function pick(row: Record<string, unknown>, keys: string[]): unknown {
  const folded = new Map<string, unknown>();
  for (const [key, value] of Object.entries(row)) folded.set(fold(key).replace(/[^a-z0-9]+/g, ""), value);
  for (const key of keys) {
    const hit = folded.get(fold(key).replace(/[^a-z0-9]+/g, ""));
    if (hit !== undefined && hit !== null) return hit;
  }
  return undefined;
}

function normalizeDate(value: string): string {
  const iso = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const us = value.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (us) return `${us[3]}-${us[1].padStart(2, "0")}-${us[2].padStart(2, "0")}`;
  return value;
}

function normalizeStatus(value: string): { status: TrackerStatus; round: string } {
  const trimmed = value.trim();
  const roundMatch = trimmed.match(/\((?:round\s*)?([^)]+)\)/i);
  const round = roundMatch?.[1]?.trim() ?? "";
  const key = fold(trimmed.replace(/\(.*?\)/g, "")).replace(/\s+/g, " ").trim();
  const compact = key.replace(/[\s_-]+/g, " ");
  const underscored = compact.replace(/ /g, "_");
  const status =
    STATUS_ALIAS[compact] ??
    STATUS_ALIAS[underscored] ??
    STATUS_ALIAS[compact.split(" ")[0] ?? ""] ??
    "Researching";
  return { status, round };
}

function normalizeScore(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const raw = typeof value === "number" ? value : Number(asText(value).replace(/%$/, ""));
  if (!Number.isFinite(raw)) return null;
  const scaled = raw > 0 && raw < 1 ? Math.round(raw * 100) : Math.round(raw);
  if (scaled < 0 || scaled > 100) return null;
  return scaled;
}

function keywordsText(value: unknown): string {
  if (Array.isArray(value)) return value.map((item) => asText(item)).filter(Boolean).join(", ");
  return asText(value);
}

function rowToJob(row: Record<string, unknown>): TrackedJob | null {
  const company = asText(pick(row, ["company", "companyName", "organization", "employer"]));
  const title = asText(pick(row, ["title", "role", "jobTitle", "roleTitle", "position"]));
  if (!company && !title) return null;
  const statusRaw = asText(pick(row, ["status", "stage"]));
  const parsedStatus = normalizeStatus(statusRaw || "Researching");
  const round = asText(pick(row, ["round"])) || parsedStatus.round;
  const id = asText(pick(row, ["id"]));
  return blankJob({
    id: id || undefined,
    company,
    title,
    url: asText(pick(row, ["url", "jobUrl", "link", "href"])),
    dateApplied: normalizeDate(asText(pick(row, ["dateApplied", "applied", "date", "appliedOn"]))),
    status: parsedStatus.status,
    statusProvided: statusRaw.length > 0,
    round,
    matchScore: normalizeScore(pick(row, ["matchScore", "score", "match", "coverage"])),
    keywords: keywordsText(pick(row, ["keywords", "keyKeywords", "keyKeywordsHit", "hits"])),
    followUp: normalizeDate(asText(pick(row, ["followUp", "followUpDate", "nextFollowUp"]))),
    materials: asText(pick(row, ["materials", "materialsVersion", "version"])),
    notes: asText(pick(row, ["notes", "nextAction", "notesNextAction", "next"])),
    posting: asText(pick(row, ["posting", "jobDescription", "description", "jd"])),
    resumeText: asText(pick(row, ["resumeText", "resume"])),
    letterText: asText(pick(row, ["letterText", "letter", "coverLetter"])),
  });
}

function unwrapFence(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json|markdown|md)?\s*([\s\S]*?)\s*```$/i);
  return (fenced?.[1] ?? trimmed).trim();
}

function rowsFromJson(value: unknown): { rows: Record<string, unknown>[]; error?: string } {
  if (Array.isArray(value)) return { rows: value.filter((item) => item && typeof item === "object") as Record<string, unknown>[] };
  if (!value || typeof value !== "object") return { rows: [], error: "The JSON needs an applications list." };
  const record = value as Record<string, unknown>;
  const list = record.applications ?? record.jobs ?? record.tracker ?? record.items ?? record.rows;
  if (!Array.isArray(list)) return { rows: [], error: "The JSON needs an applications list." };
  return { rows: list.filter((item) => item && typeof item === "object") as Record<string, unknown>[] };
}

function parseMarkdownTable(text: string): Record<string, unknown>[] | null {
  const lines = text
    .split(/\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("|"));
  if (lines.length < 2) return null;
  const cells = (line: string) =>
    line
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim());
  const header = cells(lines[0] ?? "");
  if (header.length < 2) return null;
  const rows: Record<string, unknown>[] = [];
  for (const line of lines.slice(1)) {
    const values = cells(line);
    if (values.every((cell) => /^:?-{2,}:?$/.test(cell))) continue;
    const row: Record<string, unknown> = {};
    header.forEach((key, index) => {
      row[key] = values[index] ?? "";
    });
    rows.push(row);
  }
  return rows;
}

export function parseTrackerImport(text: string): { jobs: TrackedJob[]; errors: string[] } {
  const source = unwrapFence(text);
  if (!source) return { jobs: [], errors: ["Paste the JSON ChatGPT returned."] };
  const errors: string[] = [];
  let rows: Record<string, unknown>[] | null = null;
  if (source.startsWith("{") || source.startsWith("[")) {
    try {
      const parsed = rowsFromJson(JSON.parse(source));
      if (parsed.error) errors.push(parsed.error);
      rows = parsed.rows;
    } catch {
      errors.push("That text is not valid JSON.");
    }
  }
  if (!rows) {
    const table = parseMarkdownTable(source);
    if (table) rows = table;
  }
  if (!rows) {
    return { jobs: [], errors: errors.length > 0 ? errors : ["Paste JSON, or the markdown tracker table."] };
  }
  const jobs: TrackedJob[] = [];
  rows.forEach((row, index) => {
    const job = rowToJob(row);
    if (!job) {
      errors.push(`Row ${index + 1} has no company or title, so it was skipped.`);
      return;
    }
    jobs.push(job);
  });
  if (jobs.length === 0 && errors.length === 0) errors.push("No applications were in that paste.");
  return { jobs, errors };
}

function matchKey(job: TrackedJob): string {
  return `${fold(job.company)}|${fold(job.title)}`;
}

function combine(prev: TrackedJob, next: TrackedJob): TrackedJob {
  const text = (current: string, incoming: string) => (incoming.trim() ? incoming : current);
  return {
    ...prev,
    company: text(prev.company, next.company),
    title: text(prev.title, next.title),
    url: text(prev.url, next.url),
    dateApplied: text(prev.dateApplied, next.dateApplied),
    status: next.statusProvided === false ? prev.status : next.status,
    round: text(prev.round, next.round),
    matchScore: next.matchScore ?? prev.matchScore,
    keywords: text(prev.keywords, next.keywords),
    followUp: text(prev.followUp, next.followUp),
    materials: text(prev.materials, next.materials),
    notes: text(prev.notes, next.notes),
    posting: text(prev.posting, next.posting),
    resumeText: text(prev.resumeText, next.resumeText),
    letterText: text(prev.letterText, next.letterText),
    statusProvided: undefined,
    updatedAt: new Date().toISOString(),
  };
}

export function applyIncoming(
  existing: TrackedJob[],
  incoming: TrackedJob[],
  mode: "merge" | "replace",
): { jobs: TrackedJob[]; added: number; updated: number } {
  const pool = [...existing];
  const used = new Set<string>();
  let added = 0;
  let updated = 0;
  const taken: TrackedJob[] = [];
  for (const job of incoming) {
    const byId = job.id ? pool.find((item) => item.id === job.id) : undefined;
    const key = matchKey(job);
    const byName =
      key !== "|"
        ? pool.find((item) => !used.has(item.id) && matchKey(item) === key)
        : undefined;
    const prev = byId && !used.has(byId.id) ? byId : byName;
    if (!prev) {
      taken.push(job);
      added += 1;
      continue;
    }
    used.add(prev.id);
    taken.push(combine(prev, job));
    updated += 1;
  }
  if (mode === "replace") return { jobs: taken, added, updated };
  const rest = pool.filter((item) => !used.has(item.id));
  return { jobs: [...rest, ...taken.filter((item) => !rest.some((prev) => prev.id === item.id))], added, updated };
}

export function isFollowUpDue(followUp: string, today: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(followUp) && followUp < today;
}
