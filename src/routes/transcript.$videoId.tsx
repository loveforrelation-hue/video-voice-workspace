import { createFileRoute, Link, type ErrorComponentProps } from "@tanstack/react-router";
import { keepPreviousData, useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { AlignLeft, BarChart3, BookOpen, Clock, Copy, Download, Sparkles, Eye, Languages, Link2, Loader2, Search, Timer, User, X, Play } from "lucide-react";
import { transcriptQuery } from "@/lib/transcript-query";
import { keywords, paragraphs, summarize, toCSV, toSRT, toStory, toVTT, type Seg } from "@/lib/transcript-utils";
import { Button } from "@/components/ui/button";
import { TranscriptPlayer } from "@/components/TranscriptPlayer";
import { activeStart, copyLine, copyView, timestamp as hms, withTimestamps, type TranscriptMode } from "@/lib/transcript-view";
import { UrlBox } from "@/components/UrlBox";

export const Route = createFileRoute("/transcript/$videoId")({
  validateSearch: (s: Record<string, unknown>) => ({ view: typeof s["view"] === "string" ? s["view"] : "story", query: typeof s["query"] === "string" ? s["query"] : "" }),
  loader: ({ context, params }) => context.queryClient.ensureQueryData(transcriptQuery(params.videoId)),
  head: ({ loaderData }) => {
    const t = loaderData?.ok ? `${loaderData.title} – Transcript | TubeScript` : "YouTube Transcript | TubeScript";
    const d = loaderData?.ok ? `Read, copy and translate the full transcript of "${loaderData.title}" by ${loaderData.author}.` : "Read, copy and translate any YouTube transcript.";
    return {
      meta: [
        { title: t }, { name: "description", content: d },
        { property: "og:title", content: t }, { property: "og:description", content: d },
        { property: "og:type", content: "article" }, { name: "twitter:card", content: "summary_large_image" },
        ...(loaderData?.ok ? [{ property: "og:image", content: `https://i.ytimg.com/vi/${loaderData.videoId}/hqdefault.jpg` }, { name: "twitter:image", content: `https://i.ytimg.com/vi/${loaderData.videoId}/hqdefault.jpg` }] : [{ name: "robots", content: "noindex" }]),
      ],
    };
  },
  pendingComponent: () => <Shell><div className="grid place-items-center py-24 text-muted-foreground"><Loader2 className="h-8 w-8 animate-spin text-primary" /><p className="mt-3">Fetching transcript…</p></div></Shell>,
  errorComponent: ({ error }: ErrorComponentProps) => <Shell><Msg text={error instanceof Error ? error.message : "Something went wrong."} /></Shell>,
  notFoundComponent: () => <Shell><Msg text="Video not found." /></Shell>,
  component: TranscriptPage,
});

function Shell({ children, videoUrl }: { children: React.ReactNode; videoUrl?: string }) {
  return <main className="mx-auto max-w-4xl px-3 py-4 sm:px-4 sm:py-6"><UrlBox key={videoUrl ?? "new"} compact initialValue={videoUrl ?? ""} /><div className="mt-4">{children}</div></main>;
}
function Msg({ text }: { text: string }) {
  return <div className="rounded-2xl border border-border bg-card p-8 text-center"><p className="font-semibold">{text}</p><Link to="/" className="mt-4 inline-block text-primary">← Try another video</Link></div>;
}

type Mode = TranscriptMode;
const MODES: { id: Mode; label: string; Icon: typeof Copy }[] = [
  { id: "story", label: "Full Story", Icon: BookOpen },
  { id: "paragraphs", label: "Paragraphs", Icon: AlignLeft },
  { id: "summary", label: "Smart Summary", Icon: Sparkles },
  { id: "search", label: "Search & Keywords", Icon: Search },
  { id: "stats", label: "Stats", Icon: BarChart3 },
  { id: "export", label: "Export", Icon: Download },
];

function TranscriptPage() {
  const { videoId } = Route.useParams();
  const base = useSuspenseQuery(transcriptQuery(videoId)).data;
  const [tlang, setTlang] = useState<{ code: string; name: string } | null>(null);
  const [ts, setTs] = useState(false);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const mode = MODES.find(m => m.id === search.view)?.id ?? "story";
  const find = search.query;
  const setMode = (view: Mode) => { void navigate({ to: ".", search: prev => ({ ...prev, view }), replace: true, resetScroll: false }); };
  const setFind = (query: string) => { void navigate({ to: ".", search: prev => ({ ...prev, query }), replace: true, resetScroll: false }); };
  const [at, setAt] = useState<{ time: number; request: number } | null>(null);
  const [time, setTime] = useState<number | null>(null);
  const tr = useQuery({ ...transcriptQuery(videoId, tlang?.code), enabled: !!tlang, placeholderData: keepPreviousData });
  const data = tlang && tr.data?.ok ? tr.data : base;
  const segs = data.ok ? data.segments : [];
  const story = useMemo(() => toStory(segs), [segs]);
  const paras = useMemo(() => paragraphs(segs, 30), [segs]);
  const summary = useMemo(() => summarize(segs, 8), [segs]);
  const kws = useMemo(() => keywords(segs, 30), [segs]);
  if (!data.ok) return <Shell videoUrl={`https://youtu.be/${videoId}`}><Msg text={data.error} /></Shell>;
  const langs = data.translatable.filter((l) => l.name.toLowerCase().includes(q.toLowerCase()));
  const words = story ? story.split(/\s+/).length : 0;
  const mins = Math.max(1, data.lengthSeconds / 60);
  const hits = find.trim() ? segs.filter((s) => s.text.toLowerCase().includes(find.trim().toLowerCase())) : [];
  const stats = [
    ["Words", words.toLocaleString()], ["Characters", story.length.toLocaleString()], ["Lines", segs.length.toLocaleString()],
    ["Paragraphs", paras.length.toLocaleString()], ["Duration", hms(data.lengthSeconds)], ["Words / minute", Math.round(words / mins).toString()],
    ["Reading time", `${Math.max(1, Math.round(words / 230))} min`], ["Speaking time", `${Math.max(1, Math.round(words / 150))} min`],
  ];
  const line = (start: number, text: string) => copyLine(start, text, ts);
  const copyText = async (text: string, msg = "Copied!") => {
    if (!text) { toast.error("Nothing to copy in this view."); return; }
    try { await navigator.clipboard.writeText(text); toast.success(msg); }
    catch { toast.error("Clipboard access was blocked. Please allow clipboard access and try again."); }
  };
  const copy = () => { void copyText(copyView(segs, mode, ts, find, stats), `${MODES.find(m => m.id === mode)?.label ?? "Transcript"} copied!`); };
  const seek = (seconds: number) => { setTime(seconds); setAt(prev => ({ time: seconds, request: (prev?.request ?? 0) + 1 })); };
  const active = time === null ? null : activeStart(mode === "paragraphs" ? paras : mode === "summary" ? summary : segs, time);
  const exports: { ext: string; mime: string; make: () => string }[] = [
    { ext: "txt", mime: "text/plain", make: () => (ts ? withTimestamps(segs) : story) },
    { ext: "srt", mime: "application/x-subrip", make: () => toSRT(segs) },
    { ext: "vtt", mime: "text/vtt", make: () => toVTT(segs) },
    { ext: "csv", mime: "text/csv", make: () => toCSV(segs) },
    { ext: "json", mime: "application/json", make: () => JSON.stringify({ videoId, title: data.title, lang: data.lang, segments: segs }, null, 2) },
    { ext: "md", mime: "text/markdown", make: () => `# ${data.title}\n\n` + paras.map((p) => `**[${hms(p.start)}]** ${p.text}`).join("\n\n") },
  ];
  const download = (e: (typeof exports)[number]) => {
    const url = URL.createObjectURL(new Blob([e.make()], { type: `${e.mime};charset=utf-8` }));
    const a = document.createElement("a"); a.href = url; a.download = `${videoId}-transcript.${e.ext}`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  };
  const row = (start: number, text: string, showTime = ts, key = start) => (
    <div key={key} aria-current={active === start ? "true" : undefined} className={`flex items-start gap-2 rounded-lg py-1 transition-colors ${active === start ? "bg-accent ring-1 ring-primary/40" : ""}`}>
      {showTime && <Button variant="ghost" title="Play from here" onClick={() => seek(start)} className="h-7 shrink-0 rounded bg-muted px-1.5 font-mono text-xs font-semibold text-primary">{hms(start)}</Button>}
      <Button variant="ghost" title={`Play from ${hms(start)}`} onClick={() => seek(start)} className="h-auto min-w-0 flex-1 justify-start whitespace-normal px-1 py-0 text-left text-[17px] font-normal leading-relaxed [overflow-wrap:anywhere]">{text}</Button>
      {!showTime && <Button variant="ghost" size="icon" title="Play this paragraph" aria-label={`Play from ${hms(start)}`} onClick={() => seek(start)} className="h-8 w-7 shrink-0 text-primary"><Play /></Button>}
      <Button variant="ghost" size="icon" title="Copy this text" aria-label={`Copy text at ${hms(start)}`} onClick={() => { void copyText(line(start, text)); }} className="h-8 w-7 shrink-0 text-muted-foreground"><Copy /></Button>
    </div>
  );

  return (
    <Shell videoUrl={`https://youtu.be/${videoId}`}>
      <article className="overflow-hidden rounded-2xl border border-border bg-card backdrop-blur-xl">
        <div className="grid grid-cols-[112px_minmax(0,1fr)] gap-3 p-3 sm:grid-cols-[200px_minmax(0,1fr)] sm:gap-4 sm:p-4">
          <a href={`https://youtu.be/${videoId}`} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl"><img src={`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`} alt={data.title} fetchPriority="high" className="aspect-video w-full object-cover" /></a>
          <div className="min-w-0">
            <h1 className="line-clamp-2 font-display text-base font-bold leading-snug sm:text-xl">{data.title}</h1>
            <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground sm:text-sm">
              <span className="inline-flex items-center gap-1"><User className="h-3.5 w-3.5" />{data.author}</span>
              <span className="inline-flex items-center gap-1"><Eye className="h-3.5 w-3.5" />{data.views.toLocaleString()}</span>
              <span className="inline-flex items-center gap-1"><Timer className="h-3.5 w-3.5" />{hms(data.lengthSeconds)}</span>
              <span>{words.toLocaleString()} words</span>
              <button type="button" title="Copy video link" aria-label="Copy video link" onClick={() => { void copyText(`https://youtu.be/${videoId}`, "Video link copied!"); }} className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-accent px-2 py-0.5 text-primary transition hover:border-primary"><Link2 className="h-3.5 w-3.5" />Copy link</button>
            </div>
          </div>
        </div>
        {at !== null && (
          <div className="relative px-3 pb-3 sm:px-4">
            <TranscriptPlayer videoId={videoId} target={at} onTime={setTime} />
            <Button variant="ghost" aria-label="Close player" onClick={() => { setAt(null); setTime(null); }} className="absolute right-5 top-2 rounded-full bg-background/80 p-1"><X className="h-4 w-4" /></Button>
          </div>
        )}
        <div className="sticky top-[65px] z-10 space-y-2 border-y border-border bg-background/90 p-3 backdrop-blur-xl">
          <div className="grid grid-cols-3 gap-1.5" aria-label="Transcript views">
            {MODES.map(({ id, label, Icon }) => (
              <Button variant="ghost" key={id} aria-pressed={mode === id} onClick={() => setMode(id)} className={`inline-flex items-center justify-center gap-1 h-11 whitespace-normal rounded-lg border px-1 py-1 text-[11px] font-semibold leading-tight transition sm:gap-1.5 sm:text-sm ${mode === id ? "border-primary bg-primary/20 text-primary" : "border-border bg-card text-muted-foreground hover:text-foreground"}`}><Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" /><span className="min-w-0 leading-tight">{label}</span></Button>
            ))}
          </div>
          <div className="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] gap-2">
            <Button variant="ghost" onClick={copy} className="inline-flex items-center justify-center gap-2 h-12 rounded-xl bg-gradient-primary py-3 text-base font-bold text-primary-foreground shadow-glow"><Copy className="h-5 w-5" />Copy</Button>
            <Button variant="ghost" aria-pressed={ts} onClick={() => setTs(!ts)} className={`inline-flex items-center justify-center gap-1 h-12 whitespace-nowrap rounded-xl border px-1 py-3 text-[11px] font-semibold transition sm:text-sm ${ts ? "border-primary bg-primary text-primary-foreground" : "border-primary/40 bg-accent text-foreground"}`}><Clock className="h-4 w-4" />Timestamp {ts ? "ON" : "OFF"}</Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => setOpen(true)} className="h-10 min-w-0 rounded-xl border-primary/40 bg-card text-primary">
              {tr.isFetching ? <Loader2 className="animate-spin" /> : <Languages />}<span className="truncate">Translate{tlang ? `: ${tlang.name}` : ""}</span>
            </Button>
            <Button variant="outline" aria-pressed={at !== null} onClick={() => at === null ? seek(0) : (setAt(null), setTime(null))} className="h-10 rounded-xl border-primary/40 bg-card text-primary"><Play />Video Sync</Button>
          </div>
          {tlang && !tr.isFetching && (tr.error || tr.data?.ok === false) && <p role="alert" className="text-xs text-destructive">Translation unavailable. Original transcript is shown. Try another language.</p>}

        </div>
        <div className="max-h-[75vh] overflow-y-auto p-4 text-[17px] leading-relaxed">
          {mode === "story" && (ts ? segs.map((s, i) => row(s.start, s.text, true, i)) : <p>{story}</p>)}
          {mode === "paragraphs" && paras.map((p, i) => <div key={i} className="mb-3 rounded-xl border border-border bg-muted/30 p-3">{row(p.start, p.text)}</div>)}
          {mode === "summary" && <>{summary.map((p, i) => <div key={i} className="mb-2 rounded-xl border-l-4 border-primary bg-muted/30 p-3">{row(p.start, p.text)}</div>)}</>}
          {mode === "search" && (
            <>
              <div className="flex items-center gap-2 rounded-xl border border-border px-3"><Search className="h-4 w-4 text-muted-foreground" /><input aria-label="Search transcript" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Search in transcript…" className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-hidden" /></div>
              {find.trim() ? (
                <><p className="my-2 text-sm text-muted-foreground">{hits.length} matches</p>{hits.map((s, i) => row(s.start, s.text, true, i))}</>
              ) : (
                <><p className="mb-2 mt-4 text-sm font-semibold">Top keywords</p><div className="flex flex-wrap gap-2">{kws.map((k) => <Button variant="ghost" key={k.word} onClick={() => setFind(k.word)} className="rounded-full border border-primary/40 bg-accent px-3 py-1 text-sm">{k.word} <span className="text-muted-foreground">{k.count}</span></Button>)}</div></>
              )}
            </>
          )}
          {mode === "stats" && <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{stats.map(([k, v]) => <div key={k} className="rounded-xl border border-border bg-muted/30 p-3"><div className="text-xs text-muted-foreground">{k}</div><div className="text-lg font-bold">{v}</div></div>)}</div>}
          {mode === "export" && <div className="grid grid-cols-3 gap-2">{exports.map((e) => <Button variant="ghost" key={e.ext} onClick={() => download(e)} className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-primary/40 bg-accent py-3 text-sm font-bold uppercase"><Download className="h-4 w-4" />{e.ext}</Button>)}</div>}
        </div>
      </article>

      {open && (
        <div className="fixed inset-0 z-[60] grid place-items-end bg-background/70 backdrop-blur-sm sm:place-items-center" onClick={() => setOpen(false)}>
          <div className="w-full max-w-md rounded-t-2xl border border-border bg-popover p-4 sm:rounded-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h2 className="font-bold">Translate transcript</h2><Button variant="ghost" aria-label="Close" onClick={() => setOpen(false)}><X className="h-5 w-5" /></Button></div>
            <div className="mt-3 flex items-center gap-2 rounded-xl border border-border px-3"><Search className="h-4 w-4 text-muted-foreground" /><input autoFocus aria-label="Search language" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search language…" className="min-w-0 flex-1 bg-transparent py-2.5 text-sm outline-hidden" /></div>
            <div className="mt-3 max-h-[50vh] overflow-y-auto">
              <Button variant="ghost" onClick={() => { setTlang(null); setOpen(false); }} className="h-auto justify-start block w-full whitespace-normal rounded-lg px-3 py-2 text-left text-sm font-semibold hover:bg-muted">Original (video language)</Button>
              {langs.map((l) => <Button variant="ghost" key={l.code} onClick={() => { setTlang(l); setOpen(false); setQ(""); }} className={`h-auto justify-start block w-full whitespace-normal rounded-lg px-3 py-2 text-left text-sm hover:bg-muted ${tlang?.code === l.code ? "text-primary" : ""}`}>{l.name}</Button>)}
              {!langs.length && <p className="p-3 text-sm text-muted-foreground">No languages found.</p>}
            </div>
          </div>
        </div>
      )}
    </Shell>
  );
}
