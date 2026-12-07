import { inspectDraft } from "./engine.ts";
import { splitLines, splitSkills } from "./text.ts";
import type { Check, Inputs, Issue, Packet } from "./types.ts";

export type PlainlineExport = {
  format: "plainline";
  version: 1;
  stale: boolean;
  candidate: {
    name: string;
    email: string;
    phone: string;
    location: string;
    targetTitle: string;
    skills: string[];
    education: { credential: string; school: string; year: string }[];
    roles: { title: string; org: string; dates: string; bullets: string[] }[];
  };
  job: {
    company: string;
    title: string;
    posting: string;
  };
  careerChange: boolean;
  bridge: string;
  resume: { text: string; words: number };
  letter: { text: string; words: number };
  review: {
    score: number;
    covered: number;
    total: number;
    swaps: { name: string; postingSays: string; recordSays: string; field: string; accepted: boolean }[];
    hits: { name: string; postingSays: string; recordSays: string; field: string }[];
    gaps: { postingSays: string; note: string }[];
    checks: Check[];
    notes: Issue[];
  };
};

export function exportFileName(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${slug || "plainline"}.json`;
}

function uniqueNotes(notes: Issue[]): Issue[] {
  const seen = new Set<string>();
  const kept: Issue[] = [];
  for (const note of notes) {
    if (seen.has(note.text)) continue;
    seen.add(note.text);
    kept.push(note);
  }
  return kept;
}

export function buildExport(args: {
  inputs: Inputs;
  rejected: readonly string[];
  resumeText: string;
  letterText: string;
  packet: Packet;
  stale: boolean;
}): PlainlineExport {
  const rejected = new Set(args.rejected);
  const draft = inspectDraft(args.resumeText, args.letterText);
  const { profile, job } = args.inputs;
  return {
    format: "plainline",
    version: 1,
    stale: args.stale,
    candidate: {
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      location: profile.location,
      targetTitle: profile.targetTitle,
      skills: splitSkills(profile.skills),
      education: profile.education
        .filter((item) => item.credential.trim() || item.school.trim() || item.year.trim())
        .map((item) => ({
          credential: item.credential,
          school: item.school,
          year: item.year,
        })),
      roles: profile.roles
        .filter((role) => role.title.trim() || role.org.trim() || role.dates.trim() || role.bullets.trim())
        .map((role) => ({
          title: role.title,
          org: role.org,
          dates: role.dates,
          bullets: splitLines(role.bullets),
        })),
    },
    job: {
      company: job.company,
      title: job.title,
      posting: job.posting,
    },
    careerChange: args.inputs.careerChange,
    bridge: args.inputs.bridge,
    resume: { text: args.resumeText, words: draft.resumeWords },
    letter: { text: args.letterText, words: draft.letterWords },
    review: {
      score: args.packet.score,
      covered: args.packet.covered,
      total: args.packet.total,
      swaps: args.packet.swaps.map((swap) => ({
        name: swap.name,
        postingSays: swap.postingSays,
        recordSays: swap.recordSays,
        field: swap.field,
        accepted: !rejected.has(swap.id),
      })),
      hits: args.packet.hits.map((hit) => ({
        name: hit.name,
        postingSays: hit.postingSays,
        recordSays: hit.recordSays,
        field: hit.field,
      })),
      gaps: args.packet.gaps.map((gap) => ({
        postingSays: gap.postingSays,
        note: gap.note,
      })),
      checks: draft.checks,
      notes: uniqueNotes([...args.packet.issues, ...draft.issues]),
    },
  };
}
