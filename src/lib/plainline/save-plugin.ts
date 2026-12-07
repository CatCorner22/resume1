import { previewPathPrefix } from "@/lib/preview-path-prefix";

export const PLUGIN_ZIP_PATH = "/resume-and-cover-letter-0.8.1.plugin.zip";
export const PLUGIN_ZIP_NAME = "resume-and-cover-letter-0.8.1.plugin.zip";

export function withPreviewPrefix(path: string): string {
  if (typeof window === "undefined") return path;
  const prefix = previewPathPrefix(window.location.hostname, window.location.pathname);
  return prefix ? `${prefix}${path}` : path;
}

export function pluginZipUrl(): string {
  if (typeof window === "undefined") return PLUGIN_ZIP_PATH;
  return new URL(withPreviewPrefix(PLUGIN_ZIP_PATH), window.location.origin).href;
}

let lastSave = 0;

export async function savePluginZip(): Promise<void> {
  const now = Date.now();
  if (now - lastSave < 1500) return;
  lastSave = now;
  const response = await fetch(withPreviewPrefix(PLUGIN_ZIP_PATH));
  if (!response.ok) throw new Error("The plugin file did not load.");
  const blob = await response.blob();
  if (blob.size < 1000) throw new Error("The plugin file did not load.");
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = PLUGIN_ZIP_NAME;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}
