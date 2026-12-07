export type Segment = { start: number; dur: number; text: string };
export type Track = { code: string; name: string; auto: boolean; url: string };
export type TranscriptResult =
  | { ok: true; videoId: string; title: string; author: string; lengthSeconds: number; views: number; tracks: { code: string; name: string; auto: boolean }[]; translatable: { code: string; name: string }[]; lang: string; segments: Segment[] }
  | { ok: false; error: string };

const APIFY_TOKEN = process.env.APIFY_TOKEN;

export async function fetchTranscript(videoId: string, lang?: string, tlang?: string): Promise<TranscriptResult> {
  try {
    if (!APIFY_TOKEN) {
      return { ok: false, error: "Apify token missing. Please add APIFY_TOKEN in Vercel." };
    }

    // Apify Actor ko request bhejo
    const response = await fetch(`https://api.apify.com/v2/acts/pintostudio~youtube-transcript-scraper/run-sync-get-dataset-items?token=${APIFY_TOKEN}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: `https://www.youtube.com/watch?v=${videoId}`,
        lang: lang || 'en'
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Apify Error:", errText);
      return { ok: false, error: "Apify server busy. Please try again." };
    }

    const data = await response.json();

    if (!data || data.length === 0) {
      return { ok: false, error: "Is video ka transcript nahi mil paya." };
    }

    const item = data[0];

    if (item.error || !item.transcript) {
       return { ok: false, error: item.error || "Transcript data empty hai." };
    }

    const segments: Segment[] = [];
    
    // Data parse karo
    if (Array.isArray(item.transcript)) {
        item.transcript.forEach((seg: any) => {
            segments.push({
                start: parseFloat(seg.start || 0),
                dur: parseFloat(seg.dur || 0),
                text: seg.text || ""
            });
        });
    } else if (typeof item.transcript === 'string') {
        segments.push({ start: 0, dur: 0, text: item.transcript });
    }

    if (segments.length === 0) {
      return { ok: false, error: "Transcript parse nahi ho paya." };
    }

    return {
      ok: true,
      videoId,
      title: item.title || "YouTube Video",
      author: item.author || "Unknown",
      lengthSeconds: segments[segments.length - 1].start + segments[segments.length - 1].dur,
      views: 0,
      tracks: [{ code: lang || "en", name: "English", auto: false }],
      translatable: [{ code: "en", name: "English" }],
      lang: lang || "en",
      segments
    };

  } catch (e: any) {
    console.error("Apify Fetch Error:", e);
    return { ok: false, error: "Server error. Please try again." };
  }
}
