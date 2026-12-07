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

    // 1. Apify se Transcript + Metadata (Title/Author) mangwao
    const response = await fetch(`https://api.apify.com/v2/acts/pintostudio~youtube-transcript-scraper/run-sync-get-dataset-items?token=${APIFY_TOKEN}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
        targetLanguage: lang || 'en',
        // Ye line Apify ko bolegi ki video ki details bhi bhej de
        includeMetadata: true 
      }),
    });

    if (!response.ok) {
      return { ok: false, error: "Apify server error. Please try again." };
    }

    const responseData = await response.json();

    // Smart Data Extraction (Jo humne pichli baar banaya tha)
    let items = [];
    if (Array.isArray(responseData)) items = responseData;
    else if (responseData && Array.isArray(responseData.data)) items = responseData.data;
    else if (responseData && Array.isArray(responseData.items)) items = responseData.items;

    if (items.length === 0) {
      return { ok: false, error: "Apify se koi data nahi aaya." };
    }

    const firstItem = items[0];
    let rawSegments = [];
    
    // Transcript dhoondo
    if (firstItem.transcript && Array.isArray(firstItem.transcript)) rawSegments = firstItem.transcript;
    else if (firstItem.data && Array.isArray(firstItem.data)) rawSegments = firstItem.data;
    else if (firstItem.segments && Array.isArray(firstItem.segments)) rawSegments = firstItem.segments;
    else if (firstItem.start !== undefined) rawSegments = items;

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
      return { ok: false, error: "Transcript format samajh nahi aaya." };
    }

    // 2. Apify se Metadata nikaalo (agar diya ho)
    let title = firstItem.title || firstItem.videoTitle || "";
    let author = firstItem.channelName || firstItem.author || "";
    let views = firstItem.viewCount || 0;
    let lengthSeconds = segments[segments.length - 1].start + segments[segments.length - 1].dur;

    // 3. Agar Apify ne title nahi diya, toh direct YouTube se nikaal lo (Backup Jugaad)
    if (!title || !author) {
        try {
            const ytRes = await fetch(`https://www.youtube.com/watch?v=${videoId}`);
            const html = await ytRes.text();
            
            // HTML me se title aur author nikaalne ka regex
            const titleMatch = html.match(/<meta name="title" content="([^"]*)"/);
            const authorMatch = html.match(/"ownerChannelName":"([^"]*)"/);
            
            if (titleMatch && titleMatch[1]) title = titleMatch[1];
            if (authorMatch && authorMatch[1]) author = authorMatch[1];
        } catch (e) {
            console.error("Metadata fetch failed");
        }
    }

    // Agar phir bhi title nahi mila
    if (!title) title = "YouTube Video";
    if (!author) author = "Unknown";
    if (lengthSeconds === 0) lengthSeconds = segments[segments.length - 1].start + segments[segments.length - 1].dur;

    return {
      ok: true,
      videoId,
      title: title,
      author: author,
      lengthSeconds: lengthSeconds,
      views: views,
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
