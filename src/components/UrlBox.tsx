import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ClipboardPaste, Copy, Sparkles } from "lucide-react";
import { extractVideoId } from "@/lib/transcript-utils";

export function UrlBox({ compact = false, initialValue = "" }: { compact?: boolean; initialValue?: string }) {
  const navigate = useNavigate();
  const [url, setUrl] = useState(initialValue);
  const go = (input: string, quiet = false) => {
    const id = extractVideoId(input);
    if (!id) { if (!quiet) toast.error("Please enter a valid YouTube link or video ID"); return; }
    void navigate({ to: "/transcript/$videoId", params: { videoId: id }, search: { view: "story", query: "" } });
  };
  return (
    <form
      className={`mx-auto flex w-full max-w-4xl flex-col gap-2 rounded-2xl border border-border bg-card p-2 text-left shadow-(--shadow-elegant) backdrop-blur-xl sm:flex-row sm:items-center ${compact ? "" : "sm:p-2.5"}`}
      onSubmit={(e) => { e.preventDefault(); go(url); }}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <input
          aria-label="YouTube URL"
          value={url}
          onChange={(e) => { setUrl(e.target.value); if (/youtu/.test(e.target.value)) go(e.target.value, true); }}
          placeholder="Paste a YouTube link... (watch, youtu.be, shorts, live)"
          className={`min-w-0 flex-1 bg-transparent px-3 outline-hidden placeholder:text-muted-foreground ${compact ? "py-2.5 text-sm" : "py-3.5 text-base"}`}
        />
        {url.trim() !== "" && (
          <button
            type="button"
            aria-label="Copy this link"
            title="Copy this link"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary"
            onClick={async () => {
              try { await navigator.clipboard.writeText(url.trim()); toast.success("Link copied!"); }
              catch { toast.error("Clipboard access was denied"); }
            }}
          >
            <Copy className="h-4 w-4" /><span className="hidden sm:inline">Copy</span>
          </button>
        )}
        <button type="button" className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-border bg-background/60 px-3 py-2.5 text-sm font-semibold text-foreground transition hover:border-primary" onClick={async () => { try { const t = await navigator.clipboard.readText(); setUrl(t); go(t); } catch { toast.error("Clipboard access was denied"); } }}>
          <ClipboardPaste className="h-4 w-4" />Paste
        </button>
      </div>
      <button type="submit" className={`inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-primary font-bold text-primary-foreground shadow-glow transition hover:-translate-y-0.5 ${compact ? "px-5 py-2.5 text-sm" : "px-7 py-3.5 text-base"}`}>
        <Sparkles className="h-4 w-4" />Get Transcript
      </button>
    </form>
  );
}
