import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { applyIncoming, blankJob, parseTrackerImport, trackerDocument } from "./tracker.ts";

describe("tracker import", () => {
  it("reads a ChatGPT JSON fence and the coach markdown table", () => {
    const fenced = parseTrackerImport(`\`\`\`json
{"format":"plainline.tracker","version":1,"applications":[
  {"company":"Northline Health","title":"Senior Cash Analyst","status":"Interview (round 2)","matchScore":"64%","dateApplied":"12/01/2026","keywords":["reconciliation","Excel"]}
]}
\`\`\``);
    assert.equal(fenced.errors.length, 0);
    assert.equal(fenced.jobs[0]?.company, "Northline Health");
    assert.equal(fenced.jobs[0]?.status, "Interview");
    assert.equal(fenced.jobs[0]?.round, "2");
    assert.equal(fenced.jobs[0]?.matchScore, 64);
    assert.equal(fenced.jobs[0]?.dateApplied, "2026-12-01");
    assert.match(fenced.jobs[0]?.keywords ?? "", /reconciliation/);

    const table = parseTrackerImport(`| Company | Role / Title | URL | Date Applied | Status | Match Score | Key Keywords Hit | Follow-up Date | Materials Version | Notes / Next Action |
|---|---|---|---|---|---|---|---|---|---|
| MidSouth Clinics | Staff Accountant | | 2026-11-02 | FOUND_SAVED | | close | 2026-11-12 | | Send the letter |`);
    assert.equal(table.jobs[0]?.status, "Researching");
    assert.equal(table.jobs[0]?.followUp, "2026-11-12");
    assert.equal(table.jobs[0]?.notes, "Send the letter");
  });

  it("merges a later paste without wiping drafts already attached", () => {
    const current = blankJob({
      id: "keep",
      company: "Northline Health",
      title: "Senior Cash Analyst",
      status: "Researching",
      resumeText: "Casey Nguyen",
      letterText: "I am applying",
      notes: "Recruiter asked for Excel only",
    });
    const incoming = parseTrackerImport(
      JSON.stringify({
        applications: [
          {
            company: "Northline Health",
            title: "Senior Cash Analyst",
            status: "Applied",
            notes: "",
            posting: "Own account reconciliation.",
          },
        ],
      }),
    ).jobs;
    const merged = applyIncoming([current], incoming, "merge");
    assert.equal(merged.added, 0);
    assert.equal(merged.updated, 1);
    assert.equal(merged.jobs.length, 1);
    assert.equal(merged.jobs[0]?.id, "keep");
    assert.equal(merged.jobs[0]?.status, "Applied");
    assert.equal(merged.jobs[0]?.resumeText, "Casey Nguyen");
    assert.equal(merged.jobs[0]?.notes, "Recruiter asked for Excel only");
    assert.match(merged.jobs[0]?.posting ?? "", /account reconciliation/);
    const quiet = parseTrackerImport(
      JSON.stringify({
        applications: [
          {
            company: "Northline Health",
            title: "Senior Cash Analyst",
            url: "https://example.com/job",
          },
        ],
      }),
    ).jobs;
    const kept = applyIncoming(merged.jobs, quiet, "merge");
    assert.equal(kept.jobs[0]?.status, "Applied");
    assert.equal(kept.jobs[0]?.url, "https://example.com/job");
    assert.equal(kept.jobs[0]?.resumeText, "Casey Nguyen");
    const doc = trackerDocument(merged.jobs);
    assert.equal(doc.format, "plainline.tracker");
    assert.equal(doc.applications[0]?.letterText, "I am applying");
  });

  it("does not invent a row that has no company or title", () => {
    const parsed = parseTrackerImport(`{"applications":[{"notes":"mystery role"}]}`);
    assert.equal(parsed.jobs.length, 0);
    assert.match(parsed.errors[0] ?? "", /no company or title/);
  });
});
