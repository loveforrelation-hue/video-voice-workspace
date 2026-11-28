export type Seg = { start: number; dur: number; text: string };

export function extractVideoId(input: string): string | null {
  const s = input.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/|v\/)([\w-]{11})/);
  return m?.[1] ?? null;
}

export function fmtTime(sec: number, ms = false): string {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.floor(sec % 60);
  const p = (n: number, l = 2) => String(n).padStart(l, "0");
  if (ms) return `${p(h)}:${p(m)}:${p(s)}.${p(Math.round((sec % 1) * 1000), 3)}`;
  return h ? `${h}:${p(m)}:${p(s)}` : `${m}:${p(s)}`;
}

const STOP = new Set("the a an and or but of to in on at for with is are was were be been it this that i you he she we they me my your our their so do does did not no yes just like have has had will would can could what which who how when where why there here from by as if then than all about up out get got im its dont know yeah oh um uh okay ok really very gonna wanna one also".split(" "));

export function keywords(segs: Seg[], n = 20): { word: string; count: number }[] {
  const c = new Map<string, number>();
  for (const s of segs) for (const w of s.text.toLowerCase().replace(/[^\p{L}\p{N}\s']/gu, " ").split(/\s+/)) {
    const x = w.replace(/'/g, "");
    if (x.length < 3 || STOP.has(x) || /^\d+$/.test(x)) continue;
    c.set(x, (c.get(x) ?? 0) + 1);
  }
  return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([word, count]) => ({ word, count }));
}

export function paragraphs(segs: Seg[], gapSec = 30): { start: number; text: string }[] {
  const out: { start: number; text: string }[] = [];
  for (const s of segs) {
    const last = out[out.length - 1];
    if (!last || s.start - last.start >= gapSec) out.push({ start: s.start, text: s.text });
    else last.text += " " + s.text;
  }
  return out;
}

export function summarize(segs: Seg[], count = 7): { start: number; text: string }[] {
  const paras = paragraphs(segs, 20);
  const kw = new Map(keywords(segs, 60).map((k) => [k.word, k.count]));
  const scored = paras.map((p, i) => {
    const words = p.text.toLowerCase().split(/\s+/);
    const score = words.reduce((a, w) => a + (kw.get(w.replace(/[^\p{L}\p{N}]/gu, "")) ?? 0), 0) / Math.sqrt(words.length + 1);
    return { ...p, i, score };
  });
  return scored.sort((a, b) => b.score - a.score).slice(0, count).sort((a, b) => a.i - b.i).map(({ start, text }) => ({ start, text }));
}

export function toSRT(segs: Seg[]) {
  return segs.map((s, i) => `${i + 1}\n${fmtTime(s.start, true).replace(".", ",")} --> ${fmtTime(s.start + (s.dur || 2), true).replace(".", ",")}\n${s.text}\n`).join("\n");
}
export function toVTT(segs: Seg[]) {
  return "WEBVTT\n\n" + segs.map((s) => `${fmtTime(s.start, true)} --> ${fmtTime(s.start + (s.dur || 2), true)}\n${s.text}\n`).join("\n");
}
export function toCSV(segs: Seg[]) {
  return "start,duration,text\n" + segs.map((s) => `${s.start.toFixed(2)},${s.dur.toFixed(2)},"${s.text.replace(/"/g, '""')}"`).join("\n");
}
export function toText(segs: Seg[], withTime: boolean) {
  return segs.map((s) => (withTime ? `[${fmtTime(s.start)}] ` : "") + s.text).join(withTime ? "\n" : " ");
}

/** Whole transcript as one flowing story: no timestamps, no line breaks, sentences joined naturally. */
export function toStory(segs: Seg[]) {
  return segs.map((s) => s.text.replace(/\[(music|applause|laughter|संगीत)\]/gi, "").trim()).filter(Boolean).join(" ").replace(/\s+/g, " ").replace(/\s+([,.!?।])/g, "$1").trim();
}
