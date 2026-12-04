import { describe, expect, it } from 'vitest';
import { activeStart, copyLine, copyView } from '@/lib/transcript-view';
import { summarize, type Seg } from '@/lib/transcript-utils';
const segs: Seg[] = [ { start: 0, dur: 3, text: 'Focus matters.' }, { start: 5, dur: 2, text: 'Focus brings progress.' }, { start: 35, dur: 3, text: 'Build useful habits.' } ];
describe('transcript workspace rules', () => {
  it('copies all paragraphs with paragraph boundaries', () => expect(copyView(segs, 'paragraphs', false)).toBe('Focus matters. Focus brings progress.\n\nBuild useful habits.'));
  it('copies only the selected smart summary', () => expect(copyView(segs, 'summary', false)).toBe(summarize(segs, 8).map(p => '• ' + p.text).join('\n')));
  it('copies a single timestamped line independently', () => expect(copyLine(35, 'Build useful habits.', true)).toBe('[00:00:35] Build useful habits.'));
  it('keeps full story without line breaks by default', () => expect(copyView(segs, 'story', false)).toBe('Focus matters. Focus brings progress. Build useful habits.'));
  it('copies filtered results instead of unrelated transcript', () => expect(copyView(segs, 'search', false, 'habits')).toBe('Build useful habits.'));
  it('does not copy keywords when a search has no matches', () => expect(copyView(segs, 'search', false, 'missing')).toBe(''));
  it('copies timestamps for every line when enabled', () => expect(copyView(segs, 'story', true)).toBe('[00:00:00] Focus matters.\n[00:00:05] Focus brings progress.\n[00:00:35] Build useful habits.'));
  it('highlights the paragraph currently playing', () => { expect(activeStart([{start:0}, {start:35}], 34)).toBe(0); expect(activeStart([{start:0}, {start:35}], 35)).toBe(35); });
});
