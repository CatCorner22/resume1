import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildPacket } from "./engine.ts";
import { buildExport } from "./export.ts";
import { parseResume } from "./parse.ts";
import { PRACTICE } from "./sample.ts";

describe("resume parse", () => {
  const packet = buildPacket(PRACTICE, new Set());

  it("lifts the practice resume without inventing a missing tool", () => {
    const parsed = parseResume(packet.resume);
    assert.equal(parsed.ok, true);
    assert.equal(parsed.name, "Casey Nguyen");
    assert.equal(parsed.email, "casey.nguyen@example.com");
    assert.equal(parsed.phone, "(865) 555-0148");
    assert.equal(parsed.location, "Knoxville, TN");
    assert.equal(parsed.roles.length, 2);
    assert.equal(parsed.roles[0]?.title, "Cash Operations Analyst");
    assert.equal(parsed.roles[0]?.org, "Regional Health System");
    assert.match(parsed.roles[0]?.dates ?? "", /2022/);
    assert.match(parsed.roles[0]?.bullets ?? "", /14 bank accounts/);
    assert.equal(parsed.education[0]?.school, "University of Tennessee");
    assert.equal(parsed.education[0]?.year, "2019");
    assert.equal(/oracle fusion/i.test(parsed.skills), false);
    assert.match(parsed.notes.join(" "), /summary was not copied/i);
  });

  it("does not turn a bullet mention into a skill", () => {
    const parsed = parseResume(`Alex Kim
alex.kim@example.com

EXPERIENCE
Analyst
North Clinic | 2020-2024
- Used Oracle Fusion once for a month-end question

SKILLS
Excel
`);
    assert.equal(parsed.skills, "Excel");
    assert.match(parsed.roles[0]?.bullets ?? "", /Oracle Fusion/);
  });

  it("reads Plainline JSON fields and ignores a date with no experience heading", () => {
    const doc = buildExport({
      inputs: PRACTICE,
      rejected: [],
      resumeText: packet.resume,
      letterText: packet.letter,
      packet,
      stale: false,
    });
    const parsed = parseResume(JSON.stringify(doc));
    assert.equal(parsed.roles.length, 2);
    assert.equal(parsed.targetTitle, "Senior Cash Analyst");
    assert.match(parsed.skills, /Excel/);

    const loose = parseResume("Jordan Lee\njordan@example.com\nWorked 2018-2022 at a clinic that is not labeled.");
    assert.equal(loose.roles.length, 0);
    assert.match(loose.notes.join(" "), /no experience heading/i);
  });

  it("keeps an open numeric date and a school range as written", () => {
    const parsed = parseResume(`Sam Lee
sam@example.com

EXPERIENCE
Analyst
North Clinic | 03/2018 - Present
- Closed the month

EDUCATION
B.S. Accounting, University of Tennessee, 2015-2019

SKILLS
CI/CD, Excel
`);
    assert.equal(parsed.roles[0]?.dates, "03/2018 - Present");
    assert.equal(/\b2026\b/.test(parsed.roles[0]?.dates ?? ""), false);
    assert.equal(parsed.education[0]?.year, "2015-2019");
    assert.equal(parsed.skills, "CI/CD, Excel");
  });
});
