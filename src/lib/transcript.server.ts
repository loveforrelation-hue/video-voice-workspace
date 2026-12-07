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

    // Apify Actor ko exact wahi format bhej rahe hain jo uske Dashboard par hai
    const response = await fetch(`https://api.apify.com/v2/acts/pintostudio~youtube-transcript-scraper/run-sync-get-dataset-items?token=${APIFY_TOKEN}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
        targetLanguage: lang || 'en'
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Apify Error:", errText);
      return { ok: false, error: "Apify server error. Please try again." };
    }

    const data = await response.json();

    if (!data || data.length === 0 || data[0].error) {
       const errorMsg = data?.[0]?.error || "Transcript data empty hai.";
       return { ok: false, error: `Apify says: ${errorMsg}` };
    }

    const item = data[0];
    const segments: Segment[] = [];
    
    // Apify se aaya hua data parse karo
    if (item.transcript && Array.isArray(item.transcript)) {
        item.transcript.forEach((seg: any) => {
            segments.push({
                start: seg.start || 0,
                dur: seg.dur || 0,
                text: seg.text || ""
            });
        });
    } else if (item.transcript && typeof item.transcript === 'string') {
        segments.push({ start: 0, dur: 0, text: item.transcript });
    } else if (item.data && item.data.transcript) {
        // Kabhi kabhi data nested hota hai
        segments.push({ start: 0, dur: 0, text: item.data.transcript });
    }

    if (segments.length === 0) {
      return { ok: false, error: "Transcript data parse nahi ho paya." };
    }

    return {
      ok: true,
      videoId,
      title: item.title || item.videoTitle || "YouTube Video",
      author: item.channelName || item.author || "Unknown",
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
