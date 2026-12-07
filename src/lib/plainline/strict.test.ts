import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PRACTICE } from "./sample.ts";
import { readSpan, strictRead } from "./strict.ts";
import type { Profile } from "./types.ts";

function profile(patch: Partial<Profile>): Profile {
  return {
    ...PRACTICE.profile,
    roles: PRACTICE.profile.roles.map((role) => ({ ...role })),
    education: PRACTICE.profile.education.map((item) => ({ ...item })),
    ...patch,
  };
}

describe("strict pair", () => {
  it("accepts a closed range and does not rewrite Present", () => {
    assert.deepEqual(readSpan("2022-2026"), {
      startYear: "2022",
      endYear: "2026",
      open: false,
      ambiguous: false,
    });
    assert.deepEqual(readSpan("03/2018 - Present"), {
      startYear: "2018",
      endYear: "",
      open: true,
      ambiguous: false,
    });
    assert.equal(strictRead(PRACTICE.profile).length, 0);
  });

  it("flags an open role that also has an end year", () => {
    const findings = strictRead(
      profile({
        roles: [
          {
            id: "role-1",
            title: "Analyst",
            org: "Clinics",
            dates: "2020-2024 Present",
            bullets: "Closed the month.",
          },
        ],
      }),
    );
    assert.match(findings.map((item) => item.text).join(" "), /open and also ends in 2024/i);
    assert.equal(findings[0]?.severity, "fix");
  });

  it("flags two jobs a strict reader can cross", () => {
    const role = {
      id: "role-1",
      title: "Analyst",
      org: "Clinics",
      dates: "2019-2022",
      bullets: "Posted entries.",
    };
    const findings = strictRead(
      profile({
        roles: [role, { ...role, id: "role-2", bullets: "Answered auditors." }],
      }),
    );
    assert.match(findings.map((item) => item.text).join(" "), /share an organization/i);
  });

  it("does not treat different capitalization as the same job", () => {
    const findings = strictRead(
      profile({
        roles: [
          {
            id: "role-1",
            title: "Analyst",
            org: "Clinics",
            dates: "2019-2022",
            bullets: "Posted entries.",
          },
          {
            id: "role-2",
            title: "analyst",
            org: "Clinics",
            dates: "2019-2022",
            bullets: "Answered auditors.",
          },
        ],
      }),
    );
    const text = findings.map((item) => item.text).join(" ");
    assert.match(text, /capitalization/i);
    assert.equal(/share an organization/i.test(text), false);
  });

  it("flags a repeated skill and a case twin without merging them", () => {
    const findings = strictRead(profile({ skills: "Excel, excel, Excel" }));
    const text = findings.map((item) => item.text).join(" ");
    assert.match(text, /same skill apart from case/i);
    assert.match(text, /listed 2 times/i);
  });
});
