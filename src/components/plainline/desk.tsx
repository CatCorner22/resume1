import { useEffect, useMemo, useState } from "react";
import { TrackerBoard } from "@/components/plainline/tracker-board";
import { buildPacket, inspectDraft } from "@/lib/plainline/engine";
import { buildExport, exportFileName } from "@/lib/plainline/export";
import { parseResume, type ParseResult } from "@/lib/plainline/parse";
import { strictRead } from "@/lib/plainline/strict";
import { pluginZipUrl, savePluginZip, withPreviewPrefix } from "@/lib/plainline/save-plugin";
import { saveTextFile } from "@/lib/plainline/save-text";
import { currentInputs, inputStamp, useDesk } from "@/lib/plainline/store";
import type { ViewId } from "@/lib/plainline/types";

const VIEWS: { id: ViewId; label: string; hint: string }[] = [
  { id: "posting", label: "Posting", hint: "The job, in their words" },
  { id: "record", label: "Record", hint: "Only work you did" },
  { id: "resume", label: "Resume", hint: "One column, plain text" },
  { id: "letter", label: "Letter", hint: "Short and specific" },
  { id: "tracker", label: "Tracker", hint: "Jobs from ChatGPT" },
  { id: "review", label: "Review", hint: "What matched, what did not" },
];

function download(filename: string, text: string, mime = "text/plain;charset=utf-8"): "saved" | "opened" | "copied" {
  return saveTextFile(filename, text, mime);
}

function openPluginDownload() {
  let framed = false;
  try {
    framed = window.parent !== window;
  } catch {
    framed = true;
  }
  if (!framed) {
    void savePluginZip();
    return;
  }
  const opened = window.open(withPreviewPrefix("/plugin"), "_blank");
  if (!opened) {
    void navigator.clipboard.writeText(pluginZipUrl()).catch(() => {});
    void savePluginZip();
  }
}

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function Desk() {
  const desk = useDesk();
  const [copied, setCopied] = useState<"" | "resume" | "letter">("");
  const [saveNote, setSaveNote] = useState("");

  useEffect(() => {
    void useDesk.persist.rehydrate();
  }, []);

  const inputs = useMemo(
    () => currentInputs(desk),
    [desk.profile, desk.job, desk.careerChange, desk.bridge],
  );
  const rejectedKey = desk.rejected.join("|");
  const packet = useMemo(
    () => buildPacket(inputs, new Set(desk.rejected)),
    [inputs, rejectedKey],
  );
  const health = useMemo(
    () => inspectDraft(desk.resumeText, desk.letterText),
    [desk.resumeText, desk.letterText],
  );
  const stale = inputStamp(inputs, desk.rejected) !== desk.builtStamp;

  async function onCopy(kind: "resume" | "letter") {
    const ok = await copyText(kind === "resume" ? desk.resumeText : desk.letterText);
    if (ok) {
      setCopied(kind);
      window.setTimeout(() => setCopied(""), 1600);
    }
  }

  function onDownloadJson() {
    const doc = buildExport({
      inputs,
      rejected: desk.rejected,
      resumeText: desk.resumeText,
      letterText: desk.letterText,
      packet,
      stale,
    });
    noteSave(
      download(exportFileName(inputs.profile.name), `${JSON.stringify(doc, null, 2)}\n`, "application/json;charset=utf-8"),
    );
  }

  function noteSave(result: "saved" | "opened" | "copied") {
    if (result === "saved") {
      setSaveNote("");
      return;
    }
    setSaveNote(
      result === "opened"
        ? "The preview cannot save a file. The export page has the full text."
        : "Copied. The preview blocked the export page, so paste the text from the clipboard.",
    );
  }

  return (
    <div className="min-h-dvh bg-paper text-ink">
      <header className="no-print sticky top-0 z-10 border-b border-line bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center bg-oxblood font-serif text-lg text-oxblood-fg">
              Pl
            </span>
            <div>
              <p className="font-serif text-xl leading-none">Plainline</p>
              <p className="text-sm text-muted">Match the posting. Invent nothing.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-ghost" onClick={() => openPluginDownload()}>
              Download plugin 0.8.1
            </button>
            <button type="button" className="btn-ghost" onClick={() => desk.loadPractice()}>
              Practice case
            </button>
            <button type="button" className="btn-primary" onClick={() => desk.build()}>
              Build drafts
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[220px_minmax(0,1fr)]">
        <nav className="no-print flex gap-2 overflow-x-auto lg:flex-col" aria-label="Steps">
          {VIEWS.map((view, index) => {
            const active = desk.view === view.id;
            return (
              <button
                key={view.id}
                type="button"
                aria-current={active ? "page" : undefined}
                onClick={() => desk.setView(view.id)}
                className={`min-h-11 shrink-0 border px-3 py-2 text-left lg:w-full ${
                  active ? "border-ink bg-ink text-paper" : "border-line bg-sheet text-ink"
                }`}
              >
                <span className="block text-xs tabular-nums text-current opacity-70">0{index + 1}</span>
                <span className="block font-medium">{view.label}</span>
                <span className={`block text-sm ${active ? "text-paper" : "text-muted"}`}>{view.hint}</span>
              </button>
            );
          })}
        </nav>

        <main className="min-w-0">
          {saveNote ? (
            <p className="no-print mb-4 border border-line bg-soft px-3 py-2 text-sm">{saveNote}</p>
          ) : null}
          {stale ? (
            <p className="no-print mb-4 border border-line bg-soft px-3 py-2 text-sm">
              The record or posting changed. Build drafts again before you trust the pages.
            </p>
          ) : null}

          {desk.view === "posting" ? <Posting /> : null}
          {desk.view === "record" ? <Record /> : null}
          {desk.view === "resume" ? (
            <Draft
              kicker="Resume"
              note="One column. Standard headings. Bullets stay in your words. The summary and skills use the posting's terms only where your record supports them."
              value={desk.resumeText}
              words={health.resumeWords}
              copied={copied === "resume"}
              onChange={desk.setResumeText}
              onCopy={() => void onCopy("resume")}
              onScrub={desk.scrubDrafts}
              onDownload={() => noteSave(download("resume.txt", desk.resumeText))}
              onDownloadJson={onDownloadJson}
            />
          ) : null}
          {desk.view === "letter" ? (
            <Draft
              kicker="Cover letter"
              note="The letter names the posting's terms, then gives the sentence from your record. It does not borrow a tool, a degree, or a number you did not enter."
              value={desk.letterText}
              words={health.letterWords}
              copied={copied === "letter"}
              onChange={desk.setLetterText}
              onCopy={() => void onCopy("letter")}
              onScrub={desk.scrubDrafts}
              onDownload={() => noteSave(download("cover-letter.txt", desk.letterText))}
              onDownloadJson={onDownloadJson}
            />
          ) : null}
          {desk.view === "tracker" ? (
            <TrackerBoard
              jobs={desk.applications}
              onApply={desk.applyTracker}
              onUpdate={desk.updateApplication}
              onRemove={desk.removeApplication}
              onOpen={(job) => {
                desk.setJob({
                  company: job.company,
                  title: job.title,
                  posting: job.posting || desk.job.posting,
                });
                desk.setView("posting");
              }}
              onAttach={desk.attachDrafts}
              onTrackCurrent={desk.trackCurrent}
            />
          ) : null}
          {desk.view === "review" ? (
            <Review
              score={packet.score}
              covered={packet.covered}
              total={packet.total}
              hits={packet.hits}
              swaps={packet.swaps}
              gaps={packet.gaps}
              rejected={desk.rejected}
              onToggle={desk.toggleRejected}
              onDownloadJson={onDownloadJson}
              issues={[...packet.issues, ...health.issues].filter(
                (issue, index, list) => list.findIndex((item) => item.text === issue.text) === index,
              )}
              checks={health.checks}
            />
          ) : null}
        </main>
      </div>
    </div>
  );
}

function Posting() {
  const job = useDesk((state) => state.job);
  const setJob = useDesk((state) => state.setJob);
  return (
    <section className="space-y-4">
      <Heading
        title="Job posting"
        body="Paste the ad. Plainline reads requirements, tools, and year asks. It does not treat a synonym as a product you have not used."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Role title" value={job.title} onChange={(title) => setJob({ title })} />
        <Field label="Organization" value={job.company} onChange={(company) => setJob({ company })} />
      </div>
      <Area
        label="Posting text"
        value={job.posting}
        rows={16}
        onChange={(posting) => setJob({ posting })}
      />
    </section>
  );
}

function Record() {
  const profile = useDesk((state) => state.profile);
  const setProfile = useDesk((state) => state.setProfile);
  const updateRole = useDesk((state) => state.updateRole);
  const addRole = useDesk((state) => state.addRole);
  const removeRole = useDesk((state) => state.removeRole);
  const updateEducation = useDesk((state) => state.updateEducation);
  const addEducation = useDesk((state) => state.addEducation);
  const removeEducation = useDesk((state) => state.removeEducation);
  const careerChange = useDesk((state) => state.careerChange);
  const setCareerChange = useDesk((state) => state.setCareerChange);
  const bridge = useDesk((state) => state.bridge);
  const setBridge = useDesk((state) => state.setBridge);
  const [pasted, setPasted] = useState("");
  const [parsed, setParsed] = useState<ParseResult | null>(null);

  function readPaste() {
    const next = parseResume(pasted);
    setParsed(next);
    if (!next.ok) return;
    setProfile({
      ...(next.name ? { name: next.name } : {}),
      ...(next.email ? { email: next.email } : {}),
      ...(next.phone ? { phone: next.phone } : {}),
      ...(next.location ? { location: next.location } : {}),
      ...(next.targetTitle ? { targetTitle: next.targetTitle } : {}),
      ...(next.skills ? { skills: next.skills } : {}),
      ...(next.roles.length
        ? {
            roles: next.roles.map((role) => ({
              id: crypto.randomUUID(),
              title: role.title,
              org: role.org,
              dates: role.dates,
              bullets: role.bullets,
            })),
          }
        : {}),
      ...(next.education.length
        ? {
            education: next.education.map((item) => ({
              id: crypto.randomUUID(),
              credential: item.credential,
              school: item.school,
              year: item.year,
            })),
          }
        : {}),
    });
  }

  return (
    <section className="space-y-6">
      <Heading
        title="Your record"
        body="Enter work you can explain in an interview. One bullet per line. Plainline will not add employers, tools, or metrics."
      />
      <div className="space-y-3 border border-line bg-sheet p-4">
        <h3 className="font-serif text-xl">Read a resume</h3>
        <p className="text-sm text-muted">
          Paste a single-column resume, or Plainline JSON. The reader copies lines that are already there. It does not
          guess a skill from a bullet, and it does not turn a summary into a job.
        </p>
        <textarea
          aria-label="Resume to read"
          className="field font-sans"
          rows={8}
          value={pasted}
          onChange={(event) => setPasted(event.target.value)}
        />
        <button type="button" className="btn-primary" onClick={readPaste}>
          Read into the record
        </button>
        {parsed ? (
          <ul className="space-y-1 text-sm">
            {parsed.ok ? (
              <li>
                Read {parsed.roles.length} role{parsed.roles.length === 1 ? "" : "s"}, {parsed.education.length} school
                {parsed.education.length === 1 ? "" : "s"}.
              </li>
            ) : (
              <li>Nothing was written into the record.</li>
            )}
            {parsed.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        ) : null}
      </div>
      <StrictPanel />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" value={profile.name} onChange={(name) => setProfile({ name })} />
        <Field label="Target title" value={profile.targetTitle} onChange={(targetTitle) => setProfile({ targetTitle })} />
        <Field label="Email" value={profile.email} onChange={(email) => setProfile({ email })} />
        <Field label="Phone" value={profile.phone} onChange={(phone) => setProfile({ phone })} />
        <Field label="Location" value={profile.location} onChange={(location) => setProfile({ location })} />
      </div>

      <div className="space-y-3">
        {profile.roles.map((role, index) => (
          <article key={role.id} className="border border-line bg-sheet p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="font-serif text-lg">Role {index + 1}</h3>
              <button type="button" className="btn-ghost" onClick={() => removeRole(role.id)}>
                Remove
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="Title" value={role.title} onChange={(title) => updateRole(role.id, { title })} />
              <Field label="Organization" value={role.org} onChange={(org) => updateRole(role.id, { org })} />
              <Field label="Dates" value={role.dates} onChange={(dates) => updateRole(role.id, { dates })} />
            </div>
            <div className="mt-3">
              <Area
                label="Bullets, one per line"
                value={role.bullets}
                rows={6}
                onChange={(bullets) => updateRole(role.id, { bullets })}
              />
            </div>
          </article>
        ))}
        <button type="button" className="btn-ghost" onClick={addRole}>
          Add role
        </button>
      </div>

      <Area
        label="Skills, separated by commas"
        value={profile.skills}
        rows={3}
        onChange={(skills) => setProfile({ skills })}
      />

      <div className="space-y-3">
        {profile.education.map((item) => (
          <div key={item.id} className="grid gap-3 border border-line bg-sheet p-4 sm:grid-cols-3">
            <Field
              label="Credential"
              value={item.credential}
              onChange={(credential) => updateEducation(item.id, { credential })}
            />
            <Field label="School" value={item.school} onChange={(school) => updateEducation(item.id, { school })} />
            <Field label="Year" value={item.year} onChange={(year) => updateEducation(item.id, { year })} />
            <button type="button" className="btn-ghost sm:col-span-3" onClick={() => removeEducation(item.id)}>
              Remove school
            </button>
          </div>
        ))}
        <button type="button" className="btn-ghost" onClick={addEducation}>
          Add school
        </button>
      </div>

      <label className="flex min-h-11 items-center gap-3 border border-line bg-sheet px-3 py-2">
        <button
          type="button"
          aria-pressed={careerChange}
          onClick={() => setCareerChange(!careerChange)}
          className={`h-6 w-11 shrink-0 border ${careerChange ? "border-oxblood bg-oxblood" : "border-line bg-paper"}`}
        >
          <span className="sr-only">{careerChange ? "On" : "Off"}</span>
        </button>
        <span>This is a career change. I will write the bridge myself.</span>
      </label>
      {careerChange ? (
        <Area
          label="Bridge, in your words"
          value={bridge}
          rows={4}
          onChange={setBridge}
        />
      ) : null}
    </section>
  );
}

function Draft(props: {
  kicker: string;
  note: string;
  value: string;
  words: number;
  copied: boolean;
  onChange: (value: string) => void;
  onCopy: () => void;
  onScrub: () => void;
  onDownload: () => void;
  onDownloadJson: () => void;
}) {
  return (
    <section className="space-y-4">
      <div className="no-print">
        <Heading title={props.kicker} body={props.note} />
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={props.onCopy}>
            {props.copied ? "Copied" : "Copy"}
          </button>
          <button type="button" className="btn-ghost" onClick={props.onScrub}>
            Scrub stock phrases
          </button>
          <button type="button" className="btn-ghost" onClick={props.onDownload}>
            Download .txt
          </button>
          <button type="button" className="btn-ghost" onClick={props.onDownloadJson}>
            Download .json
          </button>
          <span className="self-center text-sm tabular-nums text-muted">{props.words} words</span>
        </div>
      </div>
      <textarea
        aria-label={props.kicker}
        className="field min-h-[36rem] font-serif leading-relaxed"
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
      />
    </section>
  );
}

function fieldLabel(field: "title" | "skills" | "bullet"): string {
  if (field === "bullet") return "a bullet";
  if (field === "skills") return "the skills line";
  return "a role title";
}

function Review(props: {
  score: number;
  covered: number;
  total: number;
  hits: { id: string; name: string; postingSays: string; recordSays: string; field: "title" | "skills" | "bullet" }[];
  swaps: { id: string; name: string; postingSays: string; recordSays: string; field: "title" | "skills" | "bullet" }[];
  gaps: { id: string; postingSays: string; note: string }[];
  rejected: string[];
  onToggle: (id: string) => void;
  onDownloadJson: () => void;
  issues: { severity: "fix" | "look"; text: string }[];
  checks: { ok: boolean; label: string }[];
}) {
  return (
    <section className="space-y-6">
      <Heading
        title="Fit review"
        body="Coverage is a hit list, not a weighted score. One mention in a role title, the skills line, or a bullet covers a requirement. A repeat does not raise it. Education and employer names do not count. Turn a swap off to keep your wording, then choose Build drafts."
      />
      <button type="button" className="btn-ghost" onClick={props.onDownloadJson}>
        Download .json
      </button>
      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Coverage" value={props.total === 0 ? "n/a" : `${props.score}%`} />
        <Stat label="Supported" value={`${props.covered}`} />
        <Stat label="Left out" value={`${props.total - props.covered}`} />
      </div>

      <section className="space-y-2">
        <h3 className="font-serif text-xl">Where it matched</h3>
        {props.hits.length === 0 ? (
          <p className="text-muted">No posting requirement is supported by a title, a skill, or a bullet yet.</p>
        ) : (
          <ul className="space-y-2">
            {props.hits.map((hit) => (
              <li key={hit.id} className="border border-line bg-sheet p-3 text-sm">
                <span className="font-medium">{hit.name}</span>
                <span className="mt-1 block text-muted">
                  Posting says "{hit.postingSays}". Found in {fieldLabel(hit.field)} as "{hit.recordSays}".
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="font-serif text-xl">Language swaps</h3>
        {props.swaps.length === 0 ? (
          <p className="text-muted">No synonym swaps. Exact wording already lines up, or nothing matched.</p>
        ) : (
          <ul className="space-y-2">
            {props.swaps.map((swap) => {
              const on = !props.rejected.includes(swap.id);
              return (
                <li key={swap.id} className="border border-line bg-sheet p-3">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => props.onToggle(swap.id)}
                    className="flex min-h-11 w-full items-start gap-3 text-left"
                  >
                    <span
                      className={`mt-1 h-5 w-5 shrink-0 border ${
                        on ? "border-oxblood bg-oxblood" : "border-line bg-paper"
                      }`}
                    />
                    <span>
                      <span className="block font-medium">{swap.name}</span>
                      <span className="block text-sm text-muted">
                        Posting says "{swap.postingSays}". Your record says "{swap.recordSays}" in {fieldLabel(swap.field)}.
                        {on
                          ? " Build will use the posting's term in the summary and skills."
                          : " Build will keep your term."}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="font-serif text-xl">Left out on purpose</h3>
        {props.gaps.length === 0 ? (
          <p className="text-muted">No gaps detected in this posting.</p>
        ) : (
          <ul className="space-y-2">
            {props.gaps.map((gap) => (
              <li key={gap.id} className="border border-line bg-sheet p-3 text-sm">
                {gap.note}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-2">
        <h3 className="font-serif text-xl">Parser checks</h3>
        <ul className="grid gap-2 sm:grid-cols-2">
          {props.checks.map((check) => (
            <li key={check.label} className="flex min-h-11 items-center gap-2 border border-line bg-sheet px-3 text-sm">
              <span className={check.ok ? "text-ink" : "text-oxblood"}>{check.ok ? "Pass" : "Fix"}</span>
              <span>{check.label}</span>
            </li>
          ))}
        </ul>
      </section>

      <StrictPanel />

      <section className="space-y-2">
        <h3 className="font-serif text-xl">Language notes</h3>
        {props.issues.length === 0 ? (
          <p className="text-muted">No stock phrases or grammar flags in the current drafts.</p>
        ) : (
          <ul className="space-y-2">
            {props.issues.map((issue) => (
              <li key={issue.text} className="border border-line bg-sheet p-3 text-sm">
                <span className="mr-2 font-medium">{issue.severity === "fix" ? "Fix" : "Look"}</span>
                {issue.text}
              </li>
            ))}
          </ul>
        )}
      </section>
    </section>
  );
}

function StrictPanel() {
  const profile = useDesk((state) => state.profile);
  const findings = strictRead(profile);
  const ready = profile.roles.some((role) => role.title.trim() || role.org.trim() || role.dates.trim());
  return (
    <div className="space-y-3 border border-line bg-sheet p-4">
      <h3 className="font-serif text-xl">Strict pair</h3>
      <p className="text-sm text-muted">
        A strict extractor counts a bullet only after the organization, the title, the start year, and the end year all
        match. Present stays open. This check never writes the current year in its place. The draft keeps bullet order.
      </p>
      {!ready ? (
        <p className="text-sm">Add a role before this check can pair a job.</p>
      ) : findings.length === 0 ? (
        <p className="text-sm">Every role has an organization, a title, and years a strict extractor can pair.</p>
      ) : (
        <ul className="space-y-2">
          {findings.map((finding) => (
            <li key={finding.text} className="text-sm">
              <span className={finding.severity === "fix" ? "mr-2 font-medium text-oxblood" : "mr-2 font-medium"}>
                {finding.severity === "fix" ? "Fix" : "Look"}
              </span>
              {finding.text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Heading(props: { title: string; body: string }) {
  return (
    <div>
      <h2 className="font-serif text-3xl text-balance">{props.title}</h2>
      <p className="mt-2 max-w-2xl text-pretty text-muted">{props.body}</p>
    </div>
  );
}

function Stat(props: { label: string; value: string }) {
  return (
    <div className="border border-line bg-sheet px-4 py-3">
      <p className="text-sm text-muted">{props.label}</p>
      <p className="font-serif text-3xl tabular-nums">{props.value}</p>
    </div>
  );
}

function Field(props: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-muted">{props.label}</span>
      <input className="field" value={props.value} onChange={(event) => props.onChange(event.target.value)} />
    </label>
  );
}

function Area(props: {
  label: string;
  value: string;
  rows: number;
  onChange: (value: string) => void;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-muted">{props.label}</span>
      <textarea
        className="field font-sans"
        rows={props.rows}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
      />
    </label>
  );
}
