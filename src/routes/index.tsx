import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Search, Copy, Download, Clock, Languages, Sparkles, History, Link2, Printer,
  ClipboardPaste, Type, AlignLeft, ListOrdered, Hash, Play, Trash2, Loader2, Zap,
} from "lucide-react";
import { getTranscript } from "@/lib/transcript.functions";
import {
  extractVideoId, fmtTime, keywords, paragraphs, summarize, toCSV, toStory, toSRT, toText, toVTT, type Seg,
} from "@/lib/transcript-utils";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Free YouTube Transcript Generator – Copy, Translate & Download | TubeScript" },
      { name: "description", content: "Get any YouTube video transcript instantly. Search, translate to 100+ languages, summarize, and download as TXT, SRT, VTT, CSV or JSON. Free, fast, no signup." },
      { property: "og:title", content: "TubeScript – Free YouTube Transcript Generator" },
      { property: "og:description", content: "Instant YouTube transcripts with search, translation, summary, keywords and SRT/VTT downloads." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    scripts: [{
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org", "@type": "WebApplication", name: "TubeScript",
        applicationCategory: "UtilitiesApplication", operatingSystem: "Any",
        offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      }),
    }, {
      type: "application/ld+json",
      children: JSON.stringify({
        "@context": "https://schema.org", "@type": "FAQPage",
        mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      }),
    }],
  }),
  component: Index,
});

type Data = Extract<Awaited<ReturnType<typeof getTranscript>>, { ok: true }>;
type HistItem = { id: string; title: string; at: number };

declare global { interface Window { YT?: any; onYouTubeIframeAPIReady?: () => void } }

function download(name: string, body: string, type = "text/plain") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([body], { type: type + ";charset=utf-8" }));
  a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
const safe = (s: string) => s.replace(/[^\w\s-]/g, "").trim().slice(0, 60) || "transcript";

function Highlight({ text, q }: { text: string; q: string }) {
  if (!q) return <>{text}</>;
  const parts = text.split(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"));
  return <>{parts.map((p, i) => p.toLowerCase() === q.toLowerCase() ? <mark key={i} className="rounded bg-primary/25 px-0.5 text-foreground">{p}</mark> : p)}</>;
}

const FAQ = [
  ["How do I get the transcript of a YouTube video?", "Paste the video link into the box above and click 'Get Transcript'. The full transcript appears in seconds, with timestamps."],
  ["Is TubeScript free to use?", "Yes, it is 100% free. There is no signup, no account and no daily limit."],
  ["Does it detect the video's language automatically?", "Yes. TubeScript loads the transcript in the language spoken in the video. You can switch to any other caption language or translation from the dropdowns."],
  ["Can I translate a YouTube transcript?", "Yes. Use the 'Translate to' dropdown to translate the transcript into 100+ languages such as English, Hindi, Spanish, French and Arabic."],
  ["Which download formats are supported?", "You can download TXT, SRT and VTT subtitle files, CSV, JSON and Markdown with clickable timestamps."],
  ["Does it work with YouTube Shorts and live streams?", "Yes, as long as the video has captions, either auto-generated or uploaded by the creator."],
  ["Why does a video show no transcript?", "Some videos have captions turned off by the creator, are private, or are too new for YouTube to generate auto-captions. In those cases no transcript is available."],
  ["Can I jump to a specific part of the video?", "Yes. Click any line or timestamp and the video player jumps to that moment. The current line is highlighted as the video plays."],
  ["Can I use transcripts for blog posts or notes?", "Yes. Use Paragraph view and Copy all to get clean text, or the Smart Summary and Keywords tabs to pull out key points and tags."],
  ["Is my data stored anywhere?", "No. Your recent videos are saved only in your own browser, and you can clear them at any time."],
];

function Index() {
  const fetchFn = useServerFn(getTranscript);
  const [url, setUrl] = useState("");
  const [data, setData] = useState<Data | null>(null);
  const [q, setQ] = useState("");
  const [filterOnly, setFilterOnly] = useState(false);
  const [showTime, setShowTime] = useState(true);
  const [paraMode, setParaMode] = useState(false);
  const [autoScroll, setAutoScroll] = useState(true);
  const [font, setFont] = useState(16);
  const [tab, setTab] = useState<"story" | "transcript" | "summary" | "keywords" | "stats">("story");
  const [cur, setCur] = useState(0);
  const [trOpen, setTrOpen] = useState(false);
  const [trQ, setTrQ] = useState("");
  const [hist, setHist] = useState<HistItem[]>([]);
  const player = useRef<any>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const m = useMutation({
    mutationFn: (v: { videoId: string; lang?: string; tlang?: string }) => fetchFn({ data: v }),
    onSuccess: (r) => {
      if (!r.ok) { toast.error(r.error); return; }
      setData(r); setTab("story");
      const h = [{ id: r.videoId, title: r.title, at: Date.now() }, ...hist.filter((x) => x.id !== r.videoId)].slice(0, 12);
      setHist(h); localStorage.setItem("ts-hist", JSON.stringify(h));
      history.replaceState(null, "", `?v=${r.videoId}`);
    },
    onError: () => toast.error("Something went wrong. Please try again."),
  });

  const run = (input = url, lang?: string, tlang?: string) => {
    const id = extractVideoId(input);
    if (!id) { toast.error("Please enter a valid YouTube link or video ID"); return; }
    m.mutate({ videoId: id, ...(lang ? { lang } : {}), ...(tlang ? { tlang } : {}) });
  };

  useEffect(() => {
    try { setHist(JSON.parse(localStorage.getItem("ts-hist") ?? "[]")); } catch { /* ignore */ }
    const v = new URLSearchParams(location.search).get("v");
    if (v) { setUrl(`https://youtu.be/${v}`); run(v); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // YouTube player for sync
  useEffect(() => {
    if (!data) return;
    const make = () => {
      player.current?.destroy?.();
      player.current = new window.YT.Player("yt-player", { videoId: data.videoId, playerVars: { rel: 0 } });
    };
    if (window.YT?.Player) make();
    else {
      window.onYouTubeIframeAPIReady = make;
      if (!document.getElementById("yt-api")) {
        const s = document.createElement("script"); s.id = "yt-api"; s.src = "https://www.youtube.com/iframe_api"; document.body.appendChild(s);
      }
    }
    const t = setInterval(() => { const c = player.current?.getCurrentTime?.(); if (typeof c === "number") setCur(c); }, 400);
    return () => clearInterval(t);
  }, [data?.videoId]);

  const segs: Seg[] = data?.segments ?? [];
  const rows = useMemo(() => (paraMode ? paragraphs(segs) : segs).map((s) => ({ start: s.start, text: s.text })), [segs, paraMode]);
  const shown = useMemo(() => (filterOnly && q ? rows.filter((r) => r.text.toLowerCase().includes(q.toLowerCase())) : rows), [rows, q, filterOnly]);
  const matches = useMemo(() => (q ? rows.filter((r) => r.text.toLowerCase().includes(q.toLowerCase())).length : 0), [rows, q]);
  const activeIdx = useMemo(() => { let i = -1; shown.forEach((r, k) => { if (r.start <= cur) i = k; }); return i; }, [shown, cur]);

  useEffect(() => {
    if (!autoScroll || activeIdx < 0 || !listRef.current) return;
    const el = listRef.current.querySelector<HTMLElement>(`[data-idx="${activeIdx}"]`);
    if (el) listRef.current.scrollTo({ top: el.offsetTop - listRef.current.offsetTop - 120, behavior: "smooth" });
  }, [activeIdx, autoScroll]);

  const plain = toText(segs, false);
  const story = useMemo(() => toStory(segs), [segs]);
  const words = plain ? plain.split(/\s+/).length : 0;
  const kws = useMemo(() => keywords(segs, 30), [segs]);
  const summary = useMemo(() => summarize(segs, 8), [segs]);
  const seek = (t: number) => { player.current?.seekTo?.(t, true); player.current?.playVideo?.(); };
  const copy = (s: string, msg = "Copied!") => { navigator.clipboard.writeText(s); toast.success(msg); };
  const base = data ? safe(data.title) : "transcript";

  const exports: [string, () => void][] = [
    ["TXT", () => download(`${base}.txt`, toText(segs, showTime))],
    ["SRT", () => download(`${base}.srt`, toSRT(segs))],
    ["VTT", () => download(`${base}.vtt`, toVTT(segs), "text/vtt")],
    ["CSV", () => download(`${base}.csv`, toCSV(segs), "text/csv")],
    ["JSON", () => download(`${base}.json`, JSON.stringify({ ...data, segments: segs }, null, 2), "application/json")],
    ["MD", () => download(`${base}.md`, `# ${data?.title}\n\n` + paragraphs(segs).map((p) => `**[${fmtTime(p.start)}](https://youtu.be/${data?.videoId}?t=${Math.floor(p.start)})** ${p.text}`).join("\n\n"))],
  ];

  const btn = "inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-2 text-sm font-medium text-foreground transition hover:border-primary hover:text-primary";
  const chip = (on: boolean) => `inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition ${on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`;

  return (
    <div className="bg-background text-foreground">

      <main className="mx-auto max-w-7xl px-4">
        <section className="py-10 text-center md:py-14">
          <p className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"><Zap className="h-3.5 w-3.5" />Free • No signup • 100+ languages</p>
          <h1 className="font-display text-4xl font-bold tracking-tight md:text-6xl">YouTube Transcript <span className="text-primary">Generator</span></h1>
          <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">Get the transcript of any YouTube video in seconds. Search it, translate it, read a smart summary and download it as SRT or TXT.</p>
          <form className="mx-auto mt-8 flex max-w-3xl flex-col gap-2 rounded-2xl border border-border bg-card p-2 shadow-(--shadow-elegant) sm:flex-row" onSubmit={(e) => { e.preventDefault(); run(); }}>
            <input aria-label="YouTube URL" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste a YouTube link… (watch, youtu.be, shorts, live)" className="min-w-0 flex-1 bg-transparent px-4 py-3 text-base outline-hidden placeholder:text-muted-foreground" />
            <button type="button" className={btn} onClick={async () => { try { const t = await navigator.clipboard.readText(); setUrl(t); run(t); } catch { toast.error("Clipboard access was denied"); } }}><ClipboardPaste className="h-4 w-4" />Paste</button>
            <button type="submit" disabled={m.isPending} className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 font-semibold text-primary-foreground transition hover:opacity-90 disabled:opacity-60">{m.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}Get Transcript</button>
          </form>
          {hist.length > 0 && !data && (
            <div className="mx-auto mt-6 max-w-3xl text-left">
              <div className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-muted-foreground"><span className="flex items-center gap-1"><History className="h-3.5 w-3.5" />Recent</span><button onClick={() => { setHist([]); localStorage.removeItem("ts-hist"); }} className="flex items-center gap-1 hover:text-destructive"><Trash2 className="h-3.5 w-3.5" />Clear</button></div>
              <div className="flex flex-wrap gap-2">{hist.map((h) => <button key={h.id} onClick={() => { setUrl(`https://youtu.be/${h.id}`); run(h.id); }} className="max-w-xs truncate rounded-full bg-muted px-3 py-1.5 text-xs hover:text-primary">{h.title}</button>)}</div>
            </div>
          )}
        </section>

        {data && (
          <section className="grid gap-6 pb-16 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
            <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
              <div className="aspect-video overflow-hidden rounded-2xl border border-border bg-muted"><div id="yt-player" className="h-full w-full" /></div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <h2 className="font-display text-lg font-bold leading-snug">{data.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{data.author} • {data.views.toLocaleString()} views • {fmtTime(data.lengthSeconds)}</p>
                <div className="mt-4 grid grid-cols-2 gap-2">
                  <label className="text-xs font-semibold text-muted-foreground">Language
                    <select className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-2 text-sm text-foreground" value={data.tracks.some((t) => t.code === data.lang) ? data.lang : ""} onChange={(e) => run(data.videoId, e.target.value)}>
                      {!data.tracks.some((t) => t.code === data.lang) && <option value="">Translated</option>}
                      {data.tracks.map((t) => <option key={t.code + t.auto} value={t.code}>{t.name}{t.auto ? " (auto)" : ""}</option>)}
                    </select>
                  </label>
                  <label className="text-xs font-semibold text-muted-foreground"><span className="flex items-center gap-1"><Languages className="h-3.5 w-3.5" />Translate to</span>
                    <select className="mt-1 w-full rounded-lg border border-border bg-background px-2 py-2 text-sm text-foreground" value="" onChange={(e) => e.target.value && run(data.videoId, undefined, e.target.value)}>
                      <option value="">Choose…</option>
                      {data.translatable.map((t) => <option key={t.code} value={t.code}>{t.name}</option>)}
                    </select>
                  </label>
                </div>
                <div className="mt-4">
                  <p className="mb-2 text-xs font-semibold text-muted-foreground">Download</p>
                  <div className="flex flex-wrap gap-2">{exports.map(([n, f]) => <button key={n} className={btn} onClick={f}><Download className="h-3.5 w-3.5" />{n}</button>)}</div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button className={btn} onClick={() => copy(story, "Transcript copied!")}><Copy className="h-4 w-4" />Copy all</button>
                  <button className={btn} onClick={() => copy(`https://youtu.be/${data.videoId}?t=${Math.floor(cur)}`, "Timestamp link copied!")}><Link2 className="h-4 w-4" />Link @ {fmtTime(cur)}</button>
                  <button className={btn} onClick={() => copy(location.href, "Share link copied!")}><Link2 className="h-4 w-4" />Share</button>
                  <button className={btn} onClick={() => window.print()}><Printer className="h-4 w-4" />Print</button>
                </div>
              </div>
            </aside>

            <div className="min-w-0 rounded-2xl border border-border bg-card">
              <div className="flex gap-1 overflow-x-auto border-b border-border p-2">
                {([["story", "Full Story", Type], ["transcript", "Timestamps", AlignLeft], ["summary", "Smart Summary", Sparkles], ["keywords", "Keywords", Hash], ["stats", "Stats", ListOrdered]] as const).map(([k, l, I]) => (
                  <button key={k} onClick={() => setTab(k)} className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold ${tab === k ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-foreground"}`}><I className="h-4 w-4" />{l}</button>
                ))}
                <div className="relative ml-auto shrink-0">
                  <button onClick={() => { setTrOpen((o) => !o); setTrQ(""); }} className="flex items-center gap-1.5 rounded-lg bg-linear-to-r from-primary to-fuchsia-500 px-3 py-2 text-sm font-bold text-white shadow-md ring-2 ring-primary/30 hover:opacity-90">
                    <Languages className="h-4 w-4" />{m.isPending ? "Translating…" : "TRANSLATE"}
                  </button>
                </div>
              </div>
              {trOpen && (
                <div className="border-b border-border bg-muted/40 p-3">
                  <input autoFocus value={trQ} onChange={(e) => setTrQ(e.target.value)} placeholder="Search a language…" aria-label="Search a language" className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm" />
                  <div className="mt-2 grid max-h-60 grid-cols-2 gap-1 overflow-y-auto sm:grid-cols-3">
                    {data.translatable.filter((t) => t.name.toLowerCase().includes(trQ.toLowerCase()) || t.code.toLowerCase().startsWith(trQ.toLowerCase())).map((t) => (
                      <button key={t.code} onClick={() => { setTrOpen(false); run(data.videoId, undefined, t.code); }} className={`truncate rounded-md px-2 py-1.5 text-left text-sm hover:bg-primary/10 hover:text-primary ${data.lang === t.code ? "bg-primary/10 font-semibold text-primary" : ""}`}>{t.name}</button>
                    ))}
                    {!data.translatable.length && <p className="col-span-full text-sm text-muted-foreground">Translation isn't available for this video.</p>}
                  </div>
                </div>
              )}

              {tab === "story" && (
                <div>
                  <div className="grid overflow-hidden border-b border-border">
                    <button onClick={() => copy(story, "Full story copied!")} className="flex items-center justify-center gap-2 bg-primary py-3 text-base font-bold text-primary-foreground hover:opacity-90"><Copy className="h-5 w-5" />Copy</button>
                  </div>
                  <p className="max-h-[70vh] overflow-y-auto p-4 leading-relaxed" style={{ fontSize: font + 2 }}>{story}</p>
                </div>
              )}

              {tab === "transcript" && (
                <>
                  <div className="space-y-3 border-b border-border p-3">
                    <div className="flex items-center gap-2 rounded-lg border border-border bg-background px-3">
                      <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
                      <input aria-label="Search transcript" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search in transcript…" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-hidden" />
                      {q && <span className="shrink-0 text-xs text-muted-foreground">{matches} matches</span>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button className={chip(showTime)} onClick={() => setShowTime(!showTime)}><Clock className="h-3.5 w-3.5" />Timestamps</button>
                      <button className={chip(paraMode)} onClick={() => setParaMode(!paraMode)}><AlignLeft className="h-3.5 w-3.5" />Paragraphs</button>
                      <button className={chip(autoScroll)} onClick={() => setAutoScroll(!autoScroll)}><Play className="h-3.5 w-3.5" />Auto-scroll</button>
                      <button className={chip(filterOnly)} onClick={() => setFilterOnly(!filterOnly)}><Search className="h-3.5 w-3.5" />Matches only</button>
                      <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground"><Type className="h-3.5 w-3.5" />
                        <button className={chip(false)} onClick={() => setFont(Math.max(12, font - 1))}>A-</button>
                        <button className={chip(false)} onClick={() => setFont(Math.min(24, font + 1))}>A+</button>
                      </span>
                    </div>
                  </div>
                  <div ref={listRef} className="max-h-[70vh] overflow-y-auto p-2" style={{ fontSize: font }}>
                    {shown.map((r, i) => (
                      <div key={i} data-idx={i} className={`group grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3 rounded-lg px-2 py-2 ${i === activeIdx ? "bg-primary/10" : "hover:bg-muted"}`}>
                        {showTime ? <button onClick={() => seek(r.start)} className="h-fit rounded bg-muted px-1.5 py-0.5 font-mono text-xs font-semibold text-primary hover:bg-primary hover:text-primary-foreground">{fmtTime(r.start)}</button> : <span />}
                        <p onClick={() => seek(r.start)} className="cursor-pointer leading-relaxed"><Highlight text={r.text} q={q} /></p>
                        <button aria-label="Copy line" onClick={() => copy(r.text)} className="h-fit text-muted-foreground opacity-60 hover:text-primary hover:opacity-100"><Copy className="h-3.5 w-3.5" /></button>
                      </div>
                    ))}
                    {!shown.length && <p className="p-6 text-center text-sm text-muted-foreground">No matches found.</p>}
                  </div>
                </>
              )}

              {tab === "summary" && (
                <div className="space-y-3 p-4">
                  <p className="text-sm text-muted-foreground">The most important moments of the video, picked by keyword weight. Click any point to watch from there.</p>
                  {summary.map((s, i) => (
                    <button key={i} onClick={() => seek(s.start)} className="block w-full rounded-xl border border-border p-3 text-left hover:border-primary">
                      <span className="font-mono text-xs font-semibold text-primary">{fmtTime(s.start)}</span>
                      <p className="mt-1 text-sm leading-relaxed">{s.text}</p>
                    </button>
                  ))}
                  <button className={btn} onClick={() => copy(summary.map((s) => `• ${s.text}`).join("\n"), "Summary copied!")}><Copy className="h-4 w-4" />Copy summary</button>
                </div>
              )}

              {tab === "keywords" && (
                <div className="p-4">
                  <p className="mb-3 text-sm text-muted-foreground">The most frequently spoken words. Click one to search for it in the transcript.</p>
                  <div className="flex flex-wrap gap-2">
                    {kws.map((k) => (
                      <button key={k.word} onClick={() => { setQ(k.word); setTab("transcript"); }} className="rounded-full border border-border px-3 py-1.5 hover:border-primary hover:text-primary" style={{ fontSize: 12 + Math.min(10, (k.count / (kws[0]?.count ?? 1)) * 10) }}>
                        {k.word} <span className="text-xs text-muted-foreground">{k.count}</span>
                      </button>
                    ))}
                  </div>
                  <button className={`${btn} mt-4`} onClick={() => copy(kws.map((k) => k.word).join(", "), "Tags copied!")}><Hash className="h-4 w-4" />Copy as tags</button>
                </div>
              )}

              {tab === "stats" && (
                <div className="grid grid-cols-2 gap-3 p-4 md:grid-cols-3">
                  {[
                    ["Words", words.toLocaleString()], ["Characters", plain.length.toLocaleString()], ["Lines", segs.length.toLocaleString()],
                    ["Read time", `${Math.max(1, Math.round(words / 230))} min`], ["Speaking speed", `${data.lengthSeconds ? Math.round(words / (data.lengthSeconds / 60)) : 0} wpm`], ["Unique words", new Set(plain.toLowerCase().split(/\s+/)).size.toLocaleString()],
                  ].map(([l, v]) => (
                    <div key={l} className="rounded-xl bg-muted p-4"><p className="text-xs font-semibold uppercase text-muted-foreground">{l}</p><p className="mt-1 font-display text-2xl font-bold">{v}</p></div>
                  ))}
                </div>
              )}
            </div>
          </section>
        )}

        <section className="grid gap-4 border-t border-border py-14 md:grid-cols-3">
          {[
            [Zap, "Instant & free", "Paste a link and get the transcript in seconds. No signup."],
            [Languages, "100+ languages", "Auto-detected original language, or translate into any language."],
            [Play, "Video sync", "Lines highlight as the video plays. Click any line to jump."],
            [Sparkles, "Smart summary", "Understand the key points without watching the whole video."],
            [Download, "6 export formats", "TXT, SRT, VTT, CSV, JSON, Markdown."],
            [Search, "Search & keywords", "Find anything instantly, plus top keywords and tags in one click."],
          ].map(([I, t, d]) => {
            const Icon = I as typeof Zap;
            return <div key={t as string} className="rounded-2xl border border-border bg-card p-5"><Icon className="h-5 w-5 text-primary" /><h3 className="mt-3 font-display font-bold">{t as string}</h3><p className="mt-1 text-sm text-muted-foreground">{d as string}</p></div>;
          })}
        </section>

        <section className="mx-auto max-w-3xl pb-16">
          <article className="mb-10 rounded-2xl border border-border bg-card p-6 md:p-8">
            <h2 className="font-display text-2xl font-bold md:text-3xl">Free YouTube Transcript Generator</h2>
            <p className="mt-3 text-muted-foreground">TubeScript is a fast, free YouTube transcript generator that turns any video into readable, searchable text. Paste a link from a regular video, a Short or a live stream, and the tool pulls the captions in the language spoken in the video, complete with timestamps.</p>
            <p className="mt-3 text-muted-foreground">Use it to write blog posts and show notes, study lectures, quote interviews, create SEO-friendly descriptions, or make subtitles. Translate the transcript into 100+ languages, read a smart summary, copy top keywords as tags, and download SRT, VTT, TXT, CSV, JSON or Markdown files in one click.</p>
            <h3 className="mt-5 font-display text-lg font-bold">How to get a YouTube transcript</h3>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
              <li>Copy the YouTube video link.</li>
              <li>Paste it into the box at the top and click Get Transcript.</li>
              <li>Search, translate, copy or download the transcript.</li>
            </ol>
          </article>
          <h2 className="mb-6 text-center font-display text-3xl font-bold">Frequently asked questions</h2>
          {FAQ.map(([qq, a]) => (
            <details key={qq} className="mb-2 rounded-xl border border-border bg-card p-4"><summary className="cursor-pointer font-semibold">{qq}</summary><p className="mt-2 text-sm text-muted-foreground">{a}</p></details>
          ))}
        </section>
      </main>
    </div>
  );
}
