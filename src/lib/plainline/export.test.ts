import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildPacket } from "./engine.ts";
import { buildExport, exportFileName } from "./export.ts";
import { PRACTICE } from "./sample.ts";

describe("json export", () => {
  const packet = buildPacket(PRACTICE, new Set());
  const doc = buildExport({
    inputs: PRACTICE,
    rejected: [],
    resumeText: packet.resume,
    letterText: packet.letter,
    packet,
    stale: false,
  });

  it("uses a stable envelope and the visible drafts", () => {
    assert.equal(doc.format, "plainline");
    assert.equal(doc.version, 1);
    assert.equal(doc.stale, false);
    assert.equal(doc.resume.text, packet.resume);
    assert.equal(doc.letter.text, packet.letter);
    assert.equal(doc.candidate.name, "Casey Nguyen");
    assert.equal(doc.candidate.roles.length, 2);
    assert.ok(doc.candidate.roles[0]?.bullets.length);
    assert.deepEqual(doc.job.title, "Senior Cash Analyst");
    assert.equal(exportFileName("Casey Nguyen"), "casey-nguyen.json");
    assert.equal(exportFileName("  "), "plainline.json");
  });

  it("keeps unsupported posting terms out of the drafts and in the gaps", () => {
    const raw = JSON.stringify(doc);
    assert.equal(/oracle fusion/i.test(doc.resume.text), false);
    assert.equal(/oracle fusion/i.test(doc.letter.text), false);
    assert.equal(doc.review.gaps.some((gap) => /oracle/i.test(gap.postingSays)), true);
    assert.equal(doc.review.score, packet.score);
    assert.equal(JSON.parse(raw).format, "plainline");
  });

  it("records a rejected swap instead of renaming it", () => {
    const variance = packet.swaps.find((swap) => swap.name === "Variance analysis");
    assert.ok(variance);
    const refused = buildPacket(PRACTICE, new Set([variance.id]));
    const exported = buildExport({
      inputs: PRACTICE,
      rejected: [variance.id],
      resumeText: refused.resume,
      letterText: refused.letter,
      packet: refused,
      stale: true,
    });
    const swap = exported.review.swaps.find((item) => item.name === "Variance analysis");
    assert.ok(swap);
    assert.equal(swap.accepted, false);
    assert.equal(exported.stale, true);
    assert.equal(/variance analysis/i.test(exported.resume.text), false);
  });
});
