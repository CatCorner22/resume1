import { withPreviewPrefix } from "./save-plugin.ts";

export const EXPORT_KEY = "plainline-export";

export type StashedExport = {
  filename: string;
  text: string;
  mime: string;
};

export function pageIsFramed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.parent !== window;
  } catch {
    return true;
  }
}

export function triggerDownload(filename: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export function saveTextFile(
  filename: string,
  text: string,
  mime = "text/plain;charset=utf-8",
): "saved" | "opened" | "copied" {
  if (!pageIsFramed()) {
    triggerDownload(filename, text, mime);
    return "saved";
  }
  const payload: StashedExport = { filename, text, mime };
  localStorage.setItem(EXPORT_KEY, JSON.stringify(payload));
  const opened = window.open(withPreviewPrefix("/export"), "_blank");
  if (opened) return "opened";
  void navigator.clipboard.writeText(text).catch(() => {});
  return "copied";
}
