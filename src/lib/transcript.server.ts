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
      return { ok: false, error: "Apify server error. Please try again." };
    }

    const responseData = await response.json();

    // SMART CHECK: Apify ka data kabhi direct array hota hai, kabhi { data: [...] } ke andar
    let items = [];
    if (Array.isArray(responseData)) {
        items = responseData;
    } else if (responseData && Array.isArray(responseData.data)) {
        items = responseData.data; // Ye tera case hai (Keys: data)
    } else if (responseData && Array.isArray(responseData.items)) {
        items = responseData.items;
    }

    if (items.length === 0) {
      return { ok: false, error: "Apify se koi data nahi aaya. Video check karein." };
    }

    // Apify ke nested data me se asli transcript array nikaalo
    const firstItem = items[0];
    let rawSegments = [];

    if (firstItem.transcript && Array.isArray(firstItem.transcript)) {
        rawSegments = firstItem.transcript;
    } else if (firstItem.data && Array.isArray(firstItem.data)) {
        rawSegments = firstItem.data;
    } else if (firstItem.segments && Array.isArray(firstItem.segments)) {
        rawSegments = firstItem.segments;
    } else if (firstItem.text) {
        // Agar seedha text mila hai
        rawSegments = [{ start: 0, dur: 0, text: firstItem.text }];
    } else if (firstItem.start !== undefined) {
        rawSegments = items; // Agar items khud hi segments hain
    }

    const segments: Segment[] = [];
    
    rawSegments.forEach((seg: any) => {
        if (seg.start !== undefined && seg.text !== undefined) {
            segments.push({
                start: parseFloat(seg.start || 0),
                dur: parseFloat(seg.dur || seg.duration || 0),
                text: seg.text || ""
            });
        }
    });

    if (segments.length === 0) {
      return { ok: false, error: `Data mila par format alag hai. Keys: ${Object.keys(firstItem).join(', ')}` };
    }

    const title = firstItem.title || firstItem.videoTitle || "YouTube Video";
    const author = firstItem.channelName || firstItem.author || "Unknown";

    return {
      ok: true,
      videoId,
      title,
      author,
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
