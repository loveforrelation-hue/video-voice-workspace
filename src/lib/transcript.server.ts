export type Segment = { start: number; dur: number; text: string };
export type Track = { code: string; name: string; auto: boolean; url: string };
export type TranscriptResult =
  | { ok: true; videoId: string; title: string; author: string; lengthSeconds: number; views: number; tracks: { code: string; name: string; auto: boolean }[]; translatable: { code: string; name: string }[]; lang: string; segments: Segment[] }
  | { ok: false; error: string };

const APIFY_TOKEN = process.env.APIFY_TOKEN;

// 10x Better Code: Ek hi API call me Transcript + Full Metadata
export async function fetchTranscript(videoId: string, lang?: string, tlang?: string): Promise<TranscriptResult> {
  try {
    if (!APIFY_TOKEN) {
      return { ok: false, error: "Apify token missing. Please add APIFY_TOKEN in Vercel." };
    }

    // Hum 'supreme_coder' ka YouTube Video & Transcript Scraper use kar rahe hain
    // Ye ek hi baar me details aur transcript dono deta hai
    const response = await fetch(`https://api.apify.com/v2/acts/supreme_coder~youtube-video-transcript-scraper/run-sync-get-dataset-items?token=${APIFY_TOKEN}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
        language: lang || 'en',
        includeMetadata: true
      }),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Apify Error:", errText);
      return { ok: false, error: "Apify server error. Please try again." };
    }

    const responseData = await response.json();

    // Data Array ya nested { data: [...] } handle karo
    let items = [];
    if (Array.isArray(responseData)) {
        items = responseData;
    } else if (responseData && Array.isArray(responseData.data)) {
        items = responseData.data;
    } else if (responseData && Array.isArray(responseData.items)) {
        items = responseData.items;
    }

    if (items.length === 0) {
      return { ok: false, error: "Apify se koi data nahi aaya. Video private ho sakta hai." };
    }

    const firstItem = items[0];
    let rawSegments = [];

    // SMART EXTRACTION: Har possible format check karo
    if (firstItem.transcript && Array.isArray(firstItem.transcript)) {
        rawSegments = firstItem.transcript;
    } else if (firstItem.segments && Array.isArray(firstItem.segments)) {
        rawSegments = firstItem.segments;
    } else if (firstItem.data && Array.isArray(firstItem.data)) {
        rawSegments = firstItem.data;
    } else if (firstItem.text) {
        rawSegments = [{ start: 0, dur: 0, text: firstItem.text }];
    } else if (firstItem.start !== undefined) {
        rawSegments = items; 
    }

    const segments: Segment[] = [];
    
    // Har segment ko safely parse karo (String ya Number dono handle karo)
    rawSegments.forEach((seg: any) => {
        if (seg.text !== undefined) {
            segments.push({
                start: parseFloat(String(seg.start || seg.offset || 0)),
                dur: parseFloat(String(seg.dur || seg.duration || 0)),
                text: String(seg.text || "").trim()
            });
        }
    });

    if (segments.length === 0) {
      return { ok: false, error: `Transcript parse nahi ho paya. Format: ${Object.keys(firstItem).join(', ')}` };
    }

    // FULL METADATA EXTRACTION (10x Better)
    // Agar Apify ne diya hai toh yahan se, nahi toh fallback empty string
    const metadata = firstItem.metadata || firstItem.videoDetails || firstItem;
    
    const title = metadata.title || metadata.videoTitle || firstItem.title || "YouTube Video";
    const author = metadata.channelName || metadata.author || metadata.ownerChannelName || firstItem.channelName || "Unknown";
    const views = Number(metadata.viewCount || metadata.views || 0);
    
    // Duration check: Agar seconds me nahi mila toh segments se calculate karo
    let lengthSeconds = Number(metadata.lengthSeconds || metadata.duration || 0);
    if (lengthSeconds === 0 && segments.length > 0) {
        lengthSeconds = segments[segments.length - 1].start + segments[segments.length - 1].dur;
    }

    return {
      ok: true,
      videoId,
      title: String(title),
      author: String(author),
      lengthSeconds: Math.round(lengthSeconds),
      views: Math.round(views),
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
