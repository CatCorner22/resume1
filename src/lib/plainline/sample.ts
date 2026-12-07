import type { Inputs } from "./types.ts";

export const PRACTICE: Inputs = {
  careerChange: false,
  bridge: "",
  job: {
    company: "Northline Health",
    title: "Senior Cash Analyst",
    posting: `Northline Health is hiring a Senior Cash Analyst.

What you will do
- Own account reconciliation for operating and payroll accounts.
- Prepare the daily cash positioning report.
- Track ACH and wires and clear breaks before month-end close.
- Write variance analysis when cash accounts move.
- Keep documentation current for the close.
- Support internal controls over cash.

What you bring
- Microsoft Excel.
- 3+ years in cash, accounting, or treasury.
- Oracle Fusion Cloud Financials.
- Clear writing.

Apply with a short letter that names work you have done.`,
  },
  profile: {
    name: "Casey Nguyen",
    email: "casey.nguyen@example.com",
    phone: "(865) 555-0148",
    location: "Knoxville, TN",
    targetTitle: "Senior Cash Analyst",
    skills: "Excel, bank reconciliation, journal entries, ACH, wire transfers, procedures, flux comments",
    education: [
      {
        id: "edu-1",
        credential: "B.S. Accounting",
        school: "University of Tennessee",
        year: "2019",
      },
    ],
    roles: [
      {
        id: "role-1",
        title: "Cash Operations Analyst",
        org: "Regional Health System",
        dates: "2022-2026",
        bullets: `Reconciled 14 bank accounts each month and cleared reconciling items before month-end close.
Matched incoming ACH and wires to expected receipts.
Built an Excel workbook that tracked unreconciled items by age and owner.
Wrote a short procedure for the daily cash position so a colleague could run it.`,
      },
      {
        id: "role-2",
        title: "Staff Accountant",
        org: "MidSouth Clinics",
        dates: "2019-2022",
        bullets: `Posted journal entries for cash, accounts payable, and payroll accruals.
Prepared flux comments when an account moved more than the team's threshold.
Answered auditor requests with the support saved in the shared folder.`,
      },
    ],
  },
};
