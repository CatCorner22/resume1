/** Concept families. Forms are true synonyms or inflections, never rival products. */

export type Cluster = {
  id: string;
  name: string;
  forms: string[];
};

export type Tool = {
  id: string;
  name: string;
  forms: string[];
};

export type Cousin = {
  posting: string[];
  record: string[];
  note: string;
};

export const CLUSTERS: Cluster[] = [
  {
    id: "reconcile",
    name: "Reconciliation",
    forms: [
      "account reconciliation",
      "bank reconciliation",
      "bank recs",
      "bank rec",
      "reconciliations",
      "reconciliation",
      "reconciling items",
      "unreconciled items",
      "unreconciled",
      "reconciling",
      "reconciled",
      "reconciles",
      "reconcile",
      "tie-outs",
      "tie-out",
      "tie outs",
      "tie out",
      "balance sheet reconciliation",
      "bank statement reconciliation",
    ],
  },
  {
    id: "close",
    name: "Period close",
    forms: [
      "month-end close",
      "month end close",
      "period close",
      "financial close",
      "close calendar",
      "close process",
      "books close",
      "close the books",
      "month-end closing",
      "soft close",
      "hard close",
    ],
  },
  {
    id: "journal",
    name: "Journal entries",
    forms: [
      "journal entries",
      "journal entry",
      "general journal",
      "adjusting entries",
      "adjusting entry",
      "posted journal entries",
      "adjusting journals",
    ],
  },
  {
    id: "variance",
    name: "Variance analysis",
    forms: [
      "variance analysis",
      "flux analysis",
      "flux explanations",
      "fluctuation analysis",
      "flux comments",
      "flux comment",
      "account fluctuations",
    ],
  },
  {
    id: "forecast",
    name: "Forecasting",
    forms: ["rolling forecast", "cash flow forecast", "financial forecast", "cash forecast", "forecasting", "forecast", "forecasted"],
  },
  {
    id: "budget",
    name: "Budgeting",
    forms: ["budget vs actual", "budgeting", "budget", "budgets"],
  },
  {
    id: "ap",
    name: "Accounts payable",
    forms: ["accounts payable", "a/p", "vendor invoices", "vendor payments", "invoice processing"],
  },
  {
    id: "ar",
    name: "Accounts receivable",
    forms: [
      "accounts receivable",
      "a/r",
      "ar aging",
      "collections calls",
      "customer invoices",
    ],
  },
  {
    id: "gl",
    name: "General ledger",
    forms: ["general ledger", "g/l", "chart of accounts"],
  },
  {
    id: "controls",
    name: "Internal controls",
    forms: [
      "internal controls",
      "internal control",
      "sox controls",
      "segregation of duties",
      "control testing",
      "key controls",
      "dual control",
      "maker-checker",
      "maker checker",
    ],
  },
  {
    id: "audit",
    name: "Audit support",
    forms: [
      "auditor requests",
      "audit requests",
      "pbc list",
      "external audit",
      "internal audit",
      "audit support",
      "pbc requests",
      "prepared by client",
    ],
  },
  {
    id: "treasury",
    name: "Treasury",
    forms: ["treasury operations", "treasury"],
  },
  {
    id: "cash",
    name: "Cash positioning",
    forms: [
      "daily cash position",
      "cash positioning",
      "cash position",
      "cash management",
      "cash report",
      "cash position report",
      "daily cash report",
    ],
  },
  {
    id: "ach",
    name: "ACH",
    forms: ["ach origination", "nacha file", "ach payments", "ach credits", "ach debits", "ach", "nacha"],
  },
  {
    id: "wire",
    name: "Wires",
    forms: ["wire transfers", "wire transfer", "incoming wires", "outgoing wires", "fedwire", "wires"],
  },
  {
    id: "accrual",
    name: "Accruals",
    forms: ["payroll accruals", "expense accruals", "accruals", "accrual", "accrued"],
  },
  {
    id: "reporting",
    name: "Financial reporting",
    forms: [
      "financial reporting",
      "management reporting",
      "board reporting",
      "financial statements",
    ],
  },
  {
    id: "docs",
    name: "Documentation",
    forms: [
      "standard operating procedure",
      "standard operating procedures",
      "documentation",
      "documented",
      "procedures",
      "procedure",
      "sop",
      "desk procedure",
      "desk procedures",
      "work instructions",
      "process documentation",
      "wrote a procedure",
    ],
  },
  {
    id: "excel",
    name: "Excel",
    forms: ["microsoft excel", "ms excel", "excel workbook", "excel"],
  },
  {
    id: "pivot",
    name: "Pivot tables",
    forms: ["pivot tables", "pivot table"],
  },
  {
    id: "lookup",
    name: "Lookups",
    forms: ["xlookup", "vlookup", "index match"],
  },
  {
    id: "stakeholder",
    name: "Stakeholders",
    forms: ["stakeholders", "stakeholder", "business partners", "business partner"],
  },
  {
    id: "cross",
    name: "Cross-functional work",
    forms: ["cross-functional", "cross functional", "across teams", "across departments"],
  },
  {
    id: "training",
    name: "Training",
    forms: ["trained staff", "staff training", "onboarding guide"],
  },
  {
    id: "improve",
    name: "Process improvement",
    forms: [
      "process improvement",
      "continuous improvement",
      "lean process",
      "kaizen",
      "reduced cycle time",
      "process change",
    ],
  },
  {
    id: "root",
    name: "Root cause",
    forms: ["root cause analysis", "root cause", "five whys", "corrective action"],
  },
  {
    id: "vendor",
    name: "Vendor management",
    forms: ["vendor management", "supplier management", "vendor setup"],
  },
  {
    id: "procure",
    name: "Procurement",
    forms: ["procurement", "purchasing", "purchase orders", "purchase order"],
  },
  {
    id: "lead",
    name: "Leading a team",
    forms: [
      "managed a team",
      "managed the team",
      "people manager",
      "direct reports",
      "led a team",
      "supervised",
    ],
  },
  {
    id: "mentor",
    name: "Mentoring",
    forms: ["mentored", "mentoring", "mentor", "coached staff", "coached"],
  },
  {
    id: "present",
    name: "Presenting",
    forms: ["presented to", "presentations", "presentation", "presented"],
  },
  {
    id: "project",
    name: "Project work",
    forms: ["project plan", "project management", "project timeline", "milestones"],
  },
  {
    id: "service",
    name: "Customer service",
    forms: ["customer service", "client service", "customer questions", "client questions"],
  },
  {
    id: "schedule",
    name: "Scheduling",
    forms: ["scheduling", "calendar management", "appointment schedule"],
  },
  {
    id: "comply",
    name: "Compliance",
    forms: ["regulatory compliance", "compliance program", "compliance"],
  },
  {
    id: "risk",
    name: "Risk review",
    forms: ["risk assessment", "risk review", "operational risk", "control risk"],
  },
  {
    id: "contract",
    name: "Contracts",
    forms: ["contract review", "reviewed contracts", "redlines", "redlined"],
  },
  {
    id: "negotiate",
    name: "Negotiation",
    forms: ["negotiated", "negotiation", "negotiate"],
  },
  {
    id: "clean",
    name: "Data cleaning",
    forms: ["data cleaning", "data cleanup", "cleansed data", "clean data"],
  },
  {
    id: "automate",
    name: "Automation",
    forms: ["automation", "automated", "automate", "scripted the"],
  },
  {
    id: "dashboard",
    name: "Dashboards",
    forms: ["dashboards", "dashboard"],
  },
  {
    id: "payroll",
    name: "Payroll",
    forms: ["payroll processing", "payroll register", "process payroll", "payroll"],
  },
  {
    id: "assets",
    name: "Fixed assets",
    forms: ["fixed asset register", "fixed assets", "fixed asset", "capital assets", "depreciation"],
  },
  {
    id: "interco",
    name: "Intercompany",
    forms: ["intercompany", "inter-company", "due to due from"],
  },
  {
    id: "consol",
    name: "Consolidation",
    forms: ["consolidation", "consolidated", "consolidations"],
  },
  {
    id: "revenue",
    name: "Revenue",
    forms: ["revenue recognition", "deferred revenue", "rev rec", "asc 606"],
  },
  {
    id: "expense",
    name: "Expenses",
    forms: ["expense reports", "expense report", "p-card", "pcard", "employee expenses"],
  },
  {
    id: "hire",
    name: "Hiring",
    forms: ["hiring manager", "recruited", "interviewed candidates"],
  },
  {
    id: "inventory",
    name: "Inventory",
    forms: ["inventory counts", "inventory count", "physical inventory", "cycle counts"],
  },
  {
    id: "invoice",
    name: "Invoicing",
    forms: ["invoicing", "invoices", "invoiced", "billing"],
  },
  {
    id: "collect",
    name: "Collections",
    forms: ["collections", "past due accounts", "dunning"],
  },
  {
    id: "qa",
    name: "Quality checks",
    forms: ["quality assurance", "quality checks", "qc review", "peer review"],
  },
  {
    id: "grants",
    name: "Sponsored research",
    forms: [
      "sponsored research",
      "sponsored programs",
      "grant accounting",
      "award management",
      "restricted funds",
      "restricted fund accounting",
      "grant closeout",
    ],
  },
  {
    id: "deposit",
    name: "Deposits",
    forms: ["bank deposits", "lockbox", "remote deposit", "remote deposit capture"],
  },
  {
    id: "positive",
    name: "Positive pay",
    forms: ["positive pay", "payee match"],
  },
  {
    id: "aging",
    name: "Aging",
    forms: ["aging report", "aging schedule", "aged receivables", "aged payables"],
  },
  {
    id: "adhoc",
    name: "Ad hoc reports",
    forms: ["ad hoc reports", "ad hoc report", "ad hoc analysis", "one-off reports"],
  },
  {
    id: "kpi",
    name: "Metrics",
    forms: ["key performance indicators", "kpis", "kpi", "operating metrics"],
  },
  {
    id: "sql",
    name: "SQL",
    forms: ["structured query language", "sql queries", "sql query", "sql"],
  },
  {
    id: "python",
    name: "Python",
    forms: ["python"],
  },
  {
    id: "vba",
    name: "VBA",
    forms: ["vba macros", "vba"],
  },
  {
    id: "powerq",
    name: "Power Query",
    forms: ["power query", "get and transform"],
  },
  {
    id: "writing",
    name: "Writing",
    forms: ["business writing", "clear writing"],
  },
  {
    id: "hipaa",
    name: "Privacy",
    forms: ["hipaa", "phi", "patient privacy", "protected health information"],
  },
  {
    id: "chart",
    name: "Clinical notes",
    forms: ["clinical notes", "charting", "progress notes", "treatment notes"],
  },
  {
    id: "patients",
    name: "Patient scheduling",
    forms: ["patient scheduling", "patient schedule", "appointment book"],
  },
  {
    id: "sterile",
    name: "Sterilization",
    forms: ["sterilization", "spore testing", "infection control"],
  },
  {
    id: "research",
    name: "Research",
    forms: ["literature review", "researched"],
  },
  {
    id: "deadline",
    name: "Deadlines",
    forms: ["deadlines", "on deadline", "met the deadline"],
  },
  {
    id: "priority",
    name: "Priorities",
    forms: ["prioritized", "priorities", "triaged"],
  },
  {
    id: "trial",
    name: "Trial balance",
    forms: ["adjusted trial balance", "trial balance"],
  },
  {
    id: "balancesheet",
    name: "Balance sheet",
    forms: ["statement of financial position", "balance sheet"],
  },
  {
    id: "incomestmt",
    name: "Income statement",
    forms: ["income statement", "profit and loss", "p&l"],
  },
  {
    id: "subledger",
    name: "Subledger",
    forms: ["sub-ledger", "subledger"],
  },
  {
    id: "cashapp",
    name: "Cash application",
    forms: ["cash application", "applied cash", "apply cash"],
  },
  {
    id: "match3",
    name: "Three-way match",
    forms: ["three-way match", "three way match", "3-way match"],
  },
  {
    id: "bankfee",
    name: "Bank fees",
    forms: ["bank fee analysis", "analyzed bank fees", "bank fees"],
  },
  {
    id: "unittest",
    name: "Unit tests",
    forms: ["unit testing", "unit tests", "unit test"],
  },
  {
    id: "codereview",
    name: "Code review",
    forms: ["code reviews", "code review", "pull request review"],
  },
  {
    id: "cicd",
    name: "Continuous integration",
    forms: ["continuous integration", "continuous deployment", "ci/cd"],
  },
  {
    id: "legal-research",
    name: "Legal research",
    forms: ["case law research", "legal research"],
  },
  {
    id: "discovery",
    name: "Discovery",
    forms: ["written discovery", "document discovery", "discovery responses"],
  },
  {
    id: "brief",
    name: "Briefs",
    forms: ["appellate brief", "legal brief", "drafted a brief"],
  },
];

export const TOOLS: Tool[] = [
  { id: "oracle-fusion", name: "Oracle Fusion", forms: ["oracle fusion cloud financials", "oracle fusion cloud", "oracle fusion"] },
  { id: "oracle-ebs", name: "Oracle E-Business Suite", forms: ["oracle e-business suite", "oracle ebs", "oracle financials"] },
  { id: "sap", name: "SAP", forms: ["sap s/4hana", "sap"] },
  { id: "netsuite", name: "NetSuite", forms: ["netsuite", "oracle netsuite"] },
  { id: "workday", name: "Workday", forms: ["workday financials", "workday"] },
  { id: "quickbooks", name: "QuickBooks", forms: ["quickbooks online", "quickbooks"] },
  { id: "blackline", name: "BlackLine", forms: ["blackline"] },
  { id: "tableau", name: "Tableau", forms: ["tableau"] },
  { id: "powerbi", name: "Power BI", forms: ["power bi", "powerbi", "power-bi"] },
  { id: "salesforce", name: "Salesforce", forms: ["salesforce"] },
  { id: "jira", name: "Jira", forms: ["jira"] },
  { id: "sharepoint", name: "SharePoint", forms: ["sharepoint"] },
  { id: "epic", name: "Epic", forms: ["epic ehr", "epic"] },
  { id: "curve", name: "Curve Hero", forms: ["curve hero", "curve dental"] },
  { id: "sheets", name: "Google Sheets", forms: ["google sheets"] },
  { id: "word", name: "Word", forms: ["microsoft word", "ms word"] },
  { id: "ppt", name: "PowerPoint", forms: ["powerpoint", "power point"] },
  { id: "intacct", name: "Sage Intacct", forms: ["sage intacct", "intacct"] },
  { id: "xero", name: "Xero", forms: ["xero"] },
  { id: "adp", name: "ADP", forms: ["adp"] },
  { id: "ukg", name: "UKG", forms: ["ukg pro", "ultipro", "ukg"] },
  { id: "paylocity", name: "Paylocity", forms: ["paylocity"] },
  { id: "gusto", name: "Gusto", forms: ["gusto payroll"] },
  { id: "concur", name: "Concur", forms: ["sap concur", "concur expense"] },
  { id: "billcom", name: "Bill.com", forms: ["bill.com", "bill com"] },
  { id: "hyperion", name: "Hyperion", forms: ["oracle hyperion", "hyperion"] },
  { id: "anaplan", name: "Anaplan", forms: ["anaplan"] },
  { id: "workiva", name: "Workiva", forms: ["workiva"] },
  { id: "snowflake", name: "Snowflake", forms: ["snowflake"] },
  { id: "github", name: "GitHub", forms: ["github"] },
  { id: "git", name: "Git", forms: ["git"] },
  { id: "figma", name: "Figma", forms: ["figma"] },
  { id: "servicenow", name: "ServiceNow", forms: ["servicenow", "service now"] },
];

/** Related, never auto-matched. Shown only as a warning. */
export const COUSINS: Cousin[] = [
  {
    posting: ["sql"],
    record: ["mysql", "postgresql", "postgres", "sql server", "t-sql", "tsql"],
    note: "Database products are related. Plainline does not rename one as SQL unless your record says SQL.",
  },
  {
    posting: ["power bi", "powerbi", "tableau"],
    record: ["tableau", "power bi", "powerbi", "excel"],
    note: "Dashboard tools are not interchangeable. The draft keeps the tool you named.",
  },
  {
    posting: ["oracle fusion", "sap", "netsuite", "workday", "quickbooks"],
    record: ["oracle fusion", "sap", "netsuite", "workday", "quickbooks"],
    note: "Accounting systems are not the same product. The draft does not swap one name for another.",
  },
  {
    posting: ["oracle fusion", "oracle ebs", "oracle e-business", "oracle financials", "oracle hyperion"],
    record: ["oracle fusion", "oracle ebs", "oracle e-business", "oracle financials", "oracle hyperion"],
    note: "Oracle products are not the same system. The draft does not rename one as another.",
  },
  {
    posting: ["adp", "ukg", "ultipro", "paylocity", "gusto payroll"],
    record: ["adp", "ukg", "ultipro", "paylocity", "gusto payroll"],
    note: "Payroll systems are not interchangeable. The draft keeps the system you named.",
  },
  {
    posting: ["github"],
    record: ["git"],
    note: "Git and GitHub are related. Plainline does not rename Git as GitHub.",
  },
];
