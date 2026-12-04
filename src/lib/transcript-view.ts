import { paragraphs, summarize, keywords, toStory, type Seg } from './transcript-utils';

export type TranscriptMode = 'story' | 'paragraphs' | 'summary' | 'search' | 'stats' | 'export';
export const timestamp = (sec: number) => [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), Math.floor(sec % 60)].map(n => String(n).padStart(2, '0')).join(':');
export const copyLine = (start: number, text: string, timed: boolean) => (timed ? `[${timestamp(start)}] ` : '') + text;
export const withTimestamps = (segs: Seg[]) => segs.map(s => copyLine(s.start, s.text, true)).join('\n');
export function copyView(segs: Seg[], mode: TranscriptMode, timed: boolean, search = '', stats: string[][] = []) {
  if (mode === 'paragraphs') return paragraphs(segs, 30).map(p => copyLine(p.start, p.text, timed)).join('\n\n');
  if (mode === 'summary') return summarize(segs, 8).map(p => '• ' + copyLine(p.start, p.text, timed)).join('\n');
  if (mode === 'search') return search.trim()
    ? segs.filter(s => s.text.toLowerCase().includes(search.trim().toLowerCase())).map(s => copyLine(s.start, s.text, timed)).join('\n')
    : keywords(segs, 30).map(k => `${k.word} (${k.count})`).join(', ');
  if (mode === 'stats') return stats.map(([k, v]) => `${k}: ${v}`).join('\n');
  return timed ? withTimestamps(segs) : toStory(segs);
}
export function activeStart(segs: { start: number }[], time: number) {
  for (let i = segs.length - 1; i >= 0; i--) { const segment = segs[i]; if (segment && segment.start <= time) return segment.start; }
  return null;
}
