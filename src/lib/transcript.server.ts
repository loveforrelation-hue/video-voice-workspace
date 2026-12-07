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

    // Apify Actor jo transcript ke saath metadata bhi deta hai
    const response = await fetch(`https://api.apify.com/v2/acts/scrapehero~youtube-transcript-scraper/run-sync-get-dataset-items?token=${APIFY_TOKEN}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: `https://www.youtube.com/watch?v=${videoId}`,
        language: lang || 'en'
      }),
    });

    if (!response.ok) {
      return { ok: false, error: "Apify server error. Please try again." };
    }

    const responseData = await response.json();
    let items = [];
    
    if (Array.isArray(responseData)) items = responseData;
    else if (responseData && Array.isArray(responseData.data)) items = responseData.data;

    if (items.length === 0) {
      return { ok: false, error: "Apify se data nahi aaya." };
    }

    const item = items[0];

    // 1. Apify ka data check karo
    let title = item.title || item.videoTitle || item.metadata?.title || "";
    let author = item.channelName || item.author || item.metadata?.channel || "";
    let views = item.viewCount || item.metadata?.views || 0;
    let lengthSeconds = item.duration || item.metadata?.duration || 0;
    
    // 2. Transcript parse karo
    let rawSegments = [];
    if (item.transcript && Array.isArray(item.transcript)) rawSegments = item.transcript;
    else if (item.data && Array.isArray(item.data)) rawSegments = item.data;
    else if (item.segments && Array.isArray(item.segments)) rawSegments = item.segments;
    else if (item.start !== undefined) rawSegments = [item];

    const segments: Segment[] = [];
    rawSegments.forEach((seg: any) => {
        if (seg.start !== undefined && seg.text !== undefined) {
            segments.push({
                start: parseFloat(seg.start || 0),
                dur: parseFloat(seg.dur || 0),
                text: seg.text || ""
            });
        }
    });

    if (segments.length === 0) {
      return { ok: false, error: "Transcript data empty hai." };
    }

    // 3. Agar Apify ne title nahi diya, toh Google ki Public API se try karo (Bina Key ke nahi, par backup)
    if (!title || !author) {
        // Yahan hum YouTube ke 'oembed' endpoint use karenge jo block nahi hota
        try {
            const oembedRes = await fetch(`https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${videoId}&format=json`);
            if (oembedRes.ok) {
                const oembedData = await oembedRes.json();
                if (!title) title = oembedData.title;
                if (!author) author = oembedData.author_name;
            }
        } catch (e) {
            console.error("Oembed Fetch failed");
        }
    }

    if (!title) title = "YouTube Video";
    if (!author) author = "Unknown";

    return {
      ok: true,
      videoId,
      title,
      author,
      lengthSeconds: lengthSeconds || (segments[segments.length - 1].start + segments[segments.length - 1].dur),
      views: Number(views),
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
