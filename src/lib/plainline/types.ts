export type Role = {
  id: string;
  title: string;
  org: string;
  dates: string;
  bullets: string;
};

export type Education = {
  id: string;
  credential: string;
  school: string;
  year: string;
};

export type Profile = {
  name: string;
  email: string;
  phone: string;
  location: string;
  targetTitle: string;
  roles: Role[];
  education: Education[];
  skills: string;
};

export type Job = {
  company: string;
  title: string;
  posting: string;
};

export type Inputs = {
  profile: Profile;
  job: Job;
  careerChange: boolean;
  bridge: string;
};

export type FieldName = "title" | "skills" | "bullet";

export type Hit = {
  id: string;
  name: string;
  postingSays: string;
  recordSays: string;
  field: FieldName;
};

export type Swap = {
  id: string;
  name: string;
  postingSays: string;
  recordSays: string;
  field: FieldName;
};

export type Gap = {
  id: string;
  postingSays: string;
  note: string;
};

export type Issue = {
  severity: "fix" | "look";
  text: string;
};

export type Check = {
  ok: boolean;
  label: string;
};

export type Packet = {
  resume: string;
  letter: string;
  score: number;
  swaps: Swap[];
  hits: Hit[];
  gaps: Gap[];
  issues: Issue[];
  checks: Check[];
  resumeWords: number;
  letterWords: number;
  covered: number;
  total: number;
};

export type ViewId = "posting" | "record" | "resume" | "letter" | "tracker" | "review";
