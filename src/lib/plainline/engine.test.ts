import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildPacket } from "./engine.ts";
import { PRACTICE } from "./sample.ts";
import { asProof, hasPhone } from "./text.ts";
import type { Inputs } from "./types.ts";

describe("plainline", () => {
  const packet = buildPacket(PRACTICE, new Set());

  it("echoes posting language only for supported work", () => {
    assert.match(packet.resume, /account reconciliation/i);
    assert.match(packet.resume, /variance analysis/i);
    assert.match(packet.resume, /flux comments/i);
    assert.equal(/oracle fusion/i.test(packet.letter), false);
    assert.match(packet.letter, /account reconciliation/i);
    if (/variance analysis/i.test(packet.letter)) {
      assert.match(packet.letter, /flux/i);
    }
  });

  it("does not invent the missing system or a year count", () => {
    assert.equal(/oracle fusion/i.test(packet.resume), false);
    assert.equal(/oracle fusion/i.test(packet.letter), false);
    assert.equal(/3\+ years/i.test(packet.resume), false);
    assert.equal(/internal controls/i.test(packet.letter), false);
    assert.equal(/clear writing/i.test(packet.letter), false);
    assert.ok(packet.gaps.some((gap) => /oracle/i.test(gap.postingSays)));
    assert.ok(packet.gaps.some((gap) => gap.id === "years"));
    assert.ok(packet.gaps.some((gap) => /internal controls/i.test(gap.postingSays)));
    assert.equal(
      packet.gaps.some((gap) => /hiring/i.test(gap.postingSays)),
      false,
    );
  });

  it("keeps a single-column resume and a plain letter", () => {
    assert.match(packet.resume, /^Casey Nguyen\n/);
    assert.match(packet.resume, /\nEXPERIENCE\n/);
    assert.match(packet.resume, /\nSKILLS\n/);
    assert.equal(packet.resume.includes("\u2014"), false);
    assert.equal(packet.letter.includes("\u2014"), false);
    assert.equal(/excited|leverage|delve|tapestry|robust/i.test(packet.letter), false);
    assert.match(packet.letter, /I can explain any line above/);
    assert.ok(packet.letterWords < 400);
    assert.ok(packet.score > 50 && packet.score < 100);
    assert.ok(packet.checks.find((check) => check.label.startsWith("A phone"))?.ok);
  });

  it("honors a rejected swap", () => {
    const variance = packet.swaps.find((swap) => swap.name === "Variance analysis");
    assert.ok(variance);
    const refused = buildPacket(PRACTICE, new Set([variance.id]));
    assert.equal(/variance analysis/i.test(refused.resume), false);
    assert.match(refused.resume, /flux comments/i);
  });

  it("does not rename a whole skill because one word matched", () => {
    const input: Inputs = {
      ...PRACTICE,
      profile: {
        ...PRACTICE.profile,
        skills: "advanced Excel models, bank reconciliation",
      },
    };
    const next = buildPacket(input, new Set());
    const skills = next.resume.split("SKILLS")[1] ?? "";
    assert.match(skills, /advanced Excel models/);
    assert.match(skills, /account reconciliation/);
  });

  it("does not treat another accounting system as Oracle", () => {
    const input: Inputs = {
      ...PRACTICE,
      profile: {
        ...PRACTICE.profile,
        skills: `${PRACTICE.profile.skills}, SAP`,
      },
    };
    const next = buildPacket(input, new Set());
    assert.equal(/oracle fusion/i.test(next.resume), false);
    assert.match(next.resume, /\bSAP\b/);
    assert.ok(next.issues.some((issue) => /not the same product/i.test(issue.text)));
  });

  it("reports the field and does not let education or a denial count", () => {
    const variance = packet.hits.find((hit) => hit.name === "Variance analysis");
    assert.equal(variance?.field, "bullet");

    const schoolOnly: Inputs = {
      ...PRACTICE,
      profile: {
        ...PRACTICE.profile,
        skills: "Excel, bank reconciliation, journal entries, ACH, wire transfers, procedures, flux comments",
        education: [
          {
            id: "edu-1",
            credential: "B.S. Accounting, Oracle Fusion Cloud",
            school: "University of Tennessee",
            year: "2019",
          },
        ],
      },
    };
    const fromSchool = buildPacket(schoolOnly, new Set());
    const schoolSkills = fromSchool.resume.split("SKILLS")[1] ?? "";
    const schoolSummary = fromSchool.resume.split("SUMMARY")[1]?.split("EXPERIENCE")[0] ?? "";
    assert.equal(/oracle fusion/i.test(schoolSkills), false);
    assert.equal(/oracle fusion/i.test(schoolSummary), false);
    assert.equal(/oracle fusion/i.test(fromSchool.letter), false);
    assert.equal(fromSchool.hits.some((hit) => /oracle/i.test(hit.name)), false);
    assert.match(
      fromSchool.gaps.find((gap) => /oracle/i.test(gap.postingSays))?.note ?? "",
      /education or an employer/i,
    );

    const denied: Inputs = {
      ...PRACTICE,
      profile: {
        ...PRACTICE.profile,
        skills: `${PRACTICE.profile.skills}, no Oracle Fusion`,
      },
    };
    const fromDenial = buildPacket(denied, new Set());
    assert.equal(/oracle fusion/i.test(fromDenial.resume), false);
    assert.match(fromDenial.gaps.find((gap) => /oracle/i.test(gap.postingSays))?.note ?? "", /denies/i);

    const employer: Inputs = {
      ...PRACTICE,
      job: {
        ...PRACTICE.job,
        company: "Workday",
        posting: `${PRACTICE.job.posting}\nWorkday.`,
      },
      profile: {
        ...PRACTICE.profile,
        roles: PRACTICE.profile.roles.map((role, index) =>
          index === 0 ? { ...role, org: "Workday" } : role,
        ),
      },
    };
    const fromEmployer = buildPacket(employer, new Set());
    const employerSkills = fromEmployer.resume.split("SKILLS")[1] ?? "";
    const employerSummary = fromEmployer.resume.split("SUMMARY")[1]?.split("EXPERIENCE")[0] ?? "";
    assert.equal(/workday/i.test(employerSkills), false);
    assert.equal(/workday/i.test(employerSummary), false);
    assert.equal(fromEmployer.hits.some((hit) => hit.name === "Workday"), false);
    assert.match(
      fromEmployer.gaps.find((gap) => /workday/i.test(gap.postingSays))?.note ?? "",
      /education or an employer/i,
    );
  });

  it("does not join a phrase across bullets or treat the employer as a requirement", () => {
    const split: Inputs = {
      ...PRACTICE,
      job: {
        company: "Power Query Inc",
        title: "Analyst",
        posting: "Must know power query.",
      },
      profile: {
        ...PRACTICE.profile,
        targetTitle: "Analyst",
        skills: "Excel",
        roles: [
          {
            id: "role-1",
            title: "Analyst",
            org: "Clinics",
            dates: "2022-2026",
            bullets: "Owned the power.\nWrote a query.",
          },
        ],
      },
    };
    const joined = buildPacket(split, new Set());
    assert.ok(joined.gaps.some((gap) => /power query/i.test(gap.postingSays)));
    assert.equal(/power query/i.test(joined.resume), false);

    const together: Inputs = {
      ...split,
      profile: {
        ...split.profile,
        roles: [
          {
            id: "role-1",
            title: "Analyst",
            org: "Clinics",
            dates: "2022-2026",
            bullets: "Built the close with power query.",
          },
        ],
      },
    };
    const held = buildPacket(together, new Set());
    assert.equal(held.hits.some((hit) => hit.name === "Power Query" && hit.field === "bullet"), true);
    assert.equal(held.gaps.some((gap) => /power query inc/i.test(gap.postingSays)), false);
  });

  it("does not raise coverage when a supported phrase is repeated", () => {
    const once = buildPacket(PRACTICE, new Set());
    const stuffed: Inputs = {
      ...PRACTICE,
      profile: {
        ...PRACTICE.profile,
        skills: `${PRACTICE.profile.skills}, Excel, Excel, Excel, Excel, Excel`,
      },
    };
    const twice = buildPacket(stuffed, new Set());
    assert.equal(twice.covered, once.covered);
    assert.equal(twice.score, once.score);
  });

  it("keeps acronyms intact in the letter", () => {
    assert.equal(asProof("ACH files for 40 companies"), "ACH files for 40 companies.");
    assert.equal(asProof("Reconciled the operating account"), "I reconciled the operating account.");
    assert.equal(hasPhone("Dates 2022-2026"), false);
    assert.equal(hasPhone("Call (865) 555-0148"), true);
  });

  it("keeps the record's bullet order when a later line matches the posting", () => {
    const packet = buildPacket(
      {
        ...PRACTICE,
        profile: {
          ...PRACTICE.profile,
          roles: [
            {
              id: "role-1",
              title: "Analyst",
              org: "Clinics",
              dates: "2022-2026",
              bullets: "Filed the paper copies.\nReconciled the operating accounts before month-end close.",
            },
          ],
        },
      },
      new Set(),
    );
    const experience = packet.resume.split("EXPERIENCE")[1] ?? "";
    const filed = experience.indexOf("Filed the paper");
    const reconciled = experience.indexOf("Reconciled the operating");
    assert.ok(filed >= 0 && reconciled > filed);
  });
});
