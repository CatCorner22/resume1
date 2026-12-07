import { useState } from "react";
import {
  CHATGPT_TRACKER_PROMPT,
  TRACKER_STATUSES,
  isFollowUpDue,
  parseTrackerImport,
  trackerDocument,
  trackerFileName,
  type TrackedJob,
  type TrackerStatus,
} from "@/lib/plainline/tracker";
import { saveTextFile } from "@/lib/plainline/save-text";

function todayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export function TrackerBoard(props: {
  jobs: TrackedJob[];
  onApply: (jobs: TrackedJob[], mode: "merge" | "replace") => { added: number; updated: number };
  onUpdate: (id: string, patch: Partial<TrackedJob>) => void;
  onRemove: (id: string) => void;
  onOpen: (job: TrackedJob) => void;
  onAttach: (id: string) => void;
  onTrackCurrent: () => void;
}) {
  const [paste, setPaste] = useState("");
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [openId, setOpenId] = useState("");
  const today = todayStamp();
  const selected = props.jobs.find((job) => job.id === openId) ?? null;

  function runImport(mode: "merge" | "replace") {
    const parsed = parseTrackerImport(paste);
    if (parsed.jobs.length === 0) {
      setMessage(parsed.errors[0] ?? "Nothing to import.");
      return;
    }
    const result = props.onApply(parsed.jobs, mode);
    const extra = parsed.errors.length > 0 ? ` ${parsed.errors[0]}` : "";
    setMessage(
      `Added ${result.added}, updated ${result.updated}.${extra} Empty fields in the paste do not erase notes or drafts already on a card.`,
    );
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(CHATGPT_TRACKER_PROMPT);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setMessage("Copy failed. Select the instruction below and copy it yourself.");
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <h2 className="font-serif text-3xl text-balance">Job tracker</h2>
        <p className="mt-2 max-w-2xl text-pretty text-muted">
          ChatGPT fills the rows. Paste its JSON here. Plainline does not invent employers, dates, or status.
        </p>
      </div>

      <div className="space-y-3 border border-line bg-sheet p-4">
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={() => void copyPrompt()}>
            {copied ? "Copied" : "Copy ChatGPT instructions"}
          </button>
          <button type="button" className="btn-ghost" onClick={() => runImport("merge")}>
            Merge paste
          </button>
          <button type="button" className="btn-ghost" onClick={() => runImport("replace")}>
            Replace with paste
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              const result = saveTextFile(
                trackerFileName(),
                `${JSON.stringify(trackerDocument(props.jobs), null, 2)}\n`,
                "application/json;charset=utf-8",
              );
              if (result === "opened") {
                setMessage("The preview cannot save a file. The export page has the tracker text.");
              } else if (result === "copied") {
                setMessage("Copied the tracker. The preview blocked the export page.");
              }
            }}
          >
            Download tracker .json
          </button>
          <button type="button" className="btn-ghost" onClick={props.onTrackCurrent}>
            Add the open posting
          </button>
        </div>
        <label className="block text-sm">
          <span className="mb-1 block text-muted">Paste from ChatGPT</span>
          <textarea
            className="field font-sans"
            rows={6}
            value={paste}
            onChange={(event) => setPaste(event.target.value)}
            placeholder='{"format":"plainline.tracker","version":1,"applications":[]}'
          />
        </label>
        {message ? <p className="text-sm">{message}</p> : null}
      </div>

      {props.jobs.length === 0 ? (
        <p className="text-muted">No applications yet. Paste the JSON, or add the posting that is open now.</p>
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {TRACKER_STATUSES.map((status) => {
            const cards = props.jobs.filter((job) => job.status === status);
            return (
              <section key={status} className="w-64 shrink-0 space-y-2">
                <h3 className="font-serif text-lg">
                  {status} <span className="text-sm text-muted tabular-nums">{cards.length}</span>
                </h3>
                {cards.map((job) => (
                  <article key={job.id} className="border border-line bg-sheet p-3">
                    <button
                      type="button"
                      className="w-full text-left"
                      onClick={() => setOpenId(job.id)}
                    >
                      <span className="block font-medium">{job.title || "Untitled role"}</span>
                      <span className="block text-sm text-muted">{job.company || "No company"}</span>
                    </button>
                    <p className={`mt-2 text-sm tabular-nums ${job.followUp && isFollowUpDue(job.followUp, today) ? "text-oxblood" : "text-muted"}`}>
                      {job.matchScore === null ? "No score" : `${job.matchScore}%`}
                      {job.followUp
                        ? isFollowUpDue(job.followUp, today)
                          ? ` · Follow up ${job.followUp}`
                          : ` · ${job.followUp}`
                        : ""}
                    </p>
                  </article>
                ))}
              </section>
            );
          })}
        </div>
      )}

      {selected ? (
        <CardEditor
          job={selected}
          today={today}
          onUpdate={props.onUpdate}
          onRemove={() => {
            props.onRemove(selected.id);
            setOpenId("");
          }}
          onOpen={() => props.onOpen(selected)}
          onAttach={() => props.onAttach(selected.id)}
        />
      ) : null}
    </section>
  );
}

function CardEditor(props: {
  job: TrackedJob;
  today: string;
  onUpdate: (id: string, patch: Partial<TrackedJob>) => void;
  onRemove: () => void;
  onOpen: () => void;
  onAttach: () => void;
}) {
  const job = props.job;
  const due = isFollowUpDue(job.followUp, props.today);
  return (
    <article className="space-y-3 border border-line bg-sheet p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h3 className="font-serif text-2xl">
          {job.title || "Untitled role"}
          {job.company ? <span className="block text-base text-muted">{job.company}</span> : null}
        </h3>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-primary" onClick={props.onOpen}>
            Open posting
          </button>
          <button type="button" className="btn-ghost" onClick={props.onAttach}>
            Attach drafts
          </button>
          <button type="button" className="btn-ghost" onClick={props.onRemove}>
            Remove
          </button>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="mb-1 block text-muted">Status</span>
          <select
            className="field"
            value={job.status}
            onChange={(event) =>
              props.onUpdate(job.id, { status: event.target.value as TrackerStatus, statusProvided: true })
            }
          >
            {TRACKER_STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </label>
        <Field label="Round" value={job.round} onChange={(round) => props.onUpdate(job.id, { round })} />
        <Field label="URL" value={job.url} onChange={(url) => props.onUpdate(job.id, { url })} />
        <Field
          label="Date applied"
          value={job.dateApplied}
          onChange={(dateApplied) => props.onUpdate(job.id, { dateApplied })}
        />
        <Field
          label={due ? "Follow-up date, due" : "Follow-up date"}
          value={job.followUp}
          onChange={(followUp) => props.onUpdate(job.id, { followUp })}
        />
        <Field
          label="Materials version"
          value={job.materials}
          onChange={(materials) => props.onUpdate(job.id, { materials })}
        />
      </div>
      <Area label="Keywords hit" value={job.keywords} onChange={(keywords) => props.onUpdate(job.id, { keywords })} />
      <Area label="Notes and next action" value={job.notes} onChange={(notes) => props.onUpdate(job.id, { notes })} />
      <Area label="Posting text" value={job.posting} rows={6} onChange={(posting) => props.onUpdate(job.id, { posting })} />
      <p className="text-sm text-muted">
        Attach drafts stores the resume and letter on this card and sets the score to the current coverage. It does not
        change the words in the draft.
      </p>
    </article>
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

function Area(props: { label: string; value: string; rows?: number; onChange: (value: string) => void }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-muted">{props.label}</span>
      <textarea
        className="field font-sans"
        rows={props.rows ?? 3}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
      />
    </label>
  );
}
