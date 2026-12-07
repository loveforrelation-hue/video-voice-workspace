export type Segment = { start: number; dur: number; text: string };
export type Track = { code: string; name: string; auto: boolean; url: string };
export type TranscriptResult =
  | { ok: true; videoId: string; title: string; author: string; lengthSeconds: number; views: number; tracks: { code: string; name: string; auto: boolean }[]; translatable: { code: string; name: string }[]; lang: string; segments: Segment[] }
  | { ok: false; error: string };

const APIFY_TOKEN = process.env.APIFY_TOKEN;
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;

export async function fetchTranscript(videoId: string, lang?: string, tlang?: string): Promise<TranscriptResult> {
  try {
    if (!APIFY_TOKEN) {
      return { ok: false, error: "Apify token missing. Please add APIFY_TOKEN in Vercel." };
    }

    // 1. Apify se Transcript Mangwao (Jo pehle chal raha tha)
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
    
    // Smart Extraction (Jo pehle chal raha tha)
    let items = [];
    if (Array.isArray(responseData)) items = responseData;
    else if (responseData && Array.isArray(responseData.data)) items = responseData.data;
    else if (responseData && Array.isArray(responseData.items)) items = responseData.items;

    if (items.length === 0) {
      return { ok: false, error: "Apify se data nahi aaya." };
    }

    const firstItem = items[0];
    let rawSegments = [];
    
    if (firstItem.transcript && Array.isArray(firstItem.transcript)) rawSegments = firstItem.transcript;
    else if (firstItem.data && Array.isArray(firstItem.data)) rawSegments = firstItem.data;
    else if (firstItem.segments && Array.isArray(firstItem.segments)) rawSegments = firstItem.segments;
    else if (firstItem.start !== undefined) rawSegments = items;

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
      return { ok: false, error: "Transcript parse nahi ho paya." };
    }

    // 2. Title aur Author Nikaalne ka Best Tarika (Teri purani YouTube API Key se)
    // Ye 100% chalega kyunki Apify + YouTube API dono free hain
    let title = "YouTube Video";
    let author = "Unknown";
    let views = 0;

    if (YOUTUBE_API_KEY) {
        try {
            const ytRes = await fetch(`https://www.googleapis.com/youtube/v3/videos?id=${videoId}&part=snippet,statistics&key=${YOUTUBE_API_KEY}`);
            if (ytRes.ok) {
                const ytData = await ytRes.json();
                if (ytData.items && ytData.items.length > 0) {
                    const video = ytData.items[0];
                    title = video.snippet.title;
                    author = video.snippet.channelTitle;
                    views = Number(video.statistics.viewCount || 0);
                }
            }
        } catch (e) {
            console.error("YouTube API fetch failed");
        }
    }

    return {
      ok: true,
      videoId,
      title,
      author,
      lengthSeconds: segments[segments.length - 1].start + segments[segments.length - 1].dur,
      views,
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
