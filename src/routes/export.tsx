import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { EXPORT_KEY, triggerDownload, type StashedExport } from "@/lib/plainline/save-text";

export const Route = createFileRoute("/export")({
  component: ExportPage,
});

function readStash(): StashedExport | null {
  try {
    const raw = localStorage.getItem(EXPORT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StashedExport;
    if (!parsed || typeof parsed.text !== "string" || typeof parsed.filename !== "string") return null;
    return parsed;
  } catch {
    return null;
  }
}

function ExportPage() {
  const [file, setFile] = useState<StashedExport | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setFile(readStash());
  }, []);

  async function copy() {
    if (!file) return;
    try {
      await navigator.clipboard.writeText(file.text);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col gap-5 px-6 py-16">
      <p className="text-sm font-semibold tracking-wide text-oxblood">Plainline export</p>
      <h1 className="font-serif text-4xl text-balance">{file?.filename ?? "No file yet"}</h1>
      <p className="text-pretty text-muted">
        The preview cannot save a file. Copy the text below, or choose Save file if you opened Plainline in its own tab.
      </p>
      {file ? (
        <>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" onClick={() => void copy()}>
              {copied ? "Copied" : "Copy text"}
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => triggerDownload(file.filename, file.text, file.mime || "text/plain;charset=utf-8")}
            >
              Save file
            </button>
          </div>
          <pre className="max-h-[60vh] overflow-auto border border-line bg-sheet p-4 font-mono text-sm whitespace-pre-wrap">
            {file.text}
          </pre>
        </>
      ) : (
        <p>Go back and choose Download again.</p>
      )}
    </main>
  );
}
