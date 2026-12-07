import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { PLUGIN_ZIP_NAME, pluginZipUrl, savePluginZip } from "@/lib/plainline/save-plugin";

export const Route = createFileRoute("/plugin")({
  component: PluginDownload,
});

function PluginDownload() {
  const [note, setNote] = useState("Saving the zip…");
  const [zipUrl, setZipUrl] = useState("");
  const [copied, setCopied] = useState(false);

  async function save() {
    try {
      await savePluginZip();
      setNote("Check your downloads for " + PLUGIN_ZIP_NAME + ".");
    } catch (error) {
      setNote(error instanceof Error ? error.message : "Could not save the plugin.");
    }
  }

  useEffect(() => {
    setZipUrl(pluginZipUrl());
    void save();
  }, []);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(zipUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-lg flex-col justify-center gap-5 px-6 py-16">
      <p className="text-sm font-semibold tracking-wide text-oxblood">Codex plugin</p>
      <h1 className="font-serif text-4xl text-balance">Version 0.8.1</h1>
      <p className="text-pretty text-muted">{note}</p>
      <button type="button" className="btn-primary w-fit" onClick={() => void save()}>
        Save zip
      </button>
      <div className="border border-line bg-sheet p-4">
        <p className="text-sm text-pretty text-muted">
          The preview blocks downloads. Copy this link and paste it into a new browser tab.
        </p>
        <p className="mt-2 break-all font-mono text-sm">{zipUrl}</p>
        <button type="button" className="btn-ghost mt-3" onClick={() => void copyLink()}>
          {copied ? "Copied" : "Copy zip link"}
        </button>
      </div>
    </main>
  );
}
