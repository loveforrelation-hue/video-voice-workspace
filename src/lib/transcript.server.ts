import { Redis } from '@upstash/redis';

export type Segment = { start: number; dur: number; text: string };
export type Track = { code: string; name: string; auto: boolean; url: string };
export type TranscriptResult =
  | { ok: true; videoId: string; title: string; author: string; lengthSeconds: number; views: number; tracks: { code: string; name: string; auto: boolean }[]; translatable: { code: string; name: string }[]; lang: string; segments: Segment[] }
  | { ok: false; error: string };

const APIFY_TOKEN = process.env.APIFY_TOKEN;
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;

// Upstash Redis setup
const redis = Redis.fromEnv();

export async function fetchTranscript(videoId: string, lang?: string, tlang?: string): Promise<TranscriptResult> {
  try {
    // 1. CACHE CHECK (Sabse pehle check karo)
    const cachedData = await redis.get(`transcript:${videoId}`);
    if (cachedData) {
        console.log("Serving from Cache!");
        return typeof cachedData === 'string' ? JSON.parse(cachedData) : cachedData as TranscriptResult;
    }

    if (!APIFY_TOKEN) {
      return { ok: false, error: "Apify token missing." };
    }

    // 2. APIFY SE DATA LAO
    const response = await fetch(`https://api.apify.com/v2/acts/pintostudio~youtube-transcript-scraper/run-sync-get-dataset-items?token=${APIFY_TOKEN}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        videoUrl: `https://www.youtube.com/watch?v=${videoId}`,
        targetLanguage: lang || 'en'
      }),
    });

    if (!response.ok) return { ok: false, error: "Apify server error." };

    const responseData = await response.json();
    let items = [];
    if (Array.isArray(responseData)) items = responseData;
    else if (responseData && Array.isArray(responseData.data)) items = responseData.data;
    else if (responseData && Array.isArray(responseData.items)) items = responseData.items;

    if (items.length === 0) return { ok: false, error: "Data nahi aaya." };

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

    // 3. AGAR CAPTIONS NAHI HAIN (Dhyan se padh)
    if (segments.length === 0) {
      const errorResult: TranscriptResult = { ok: false, error: "Is video me captions nahi hain." };
      // Error ko bhi 1 ghante ke liye cache kar do, taaki baar baar Apify ka credit na kate
      await redis.setex(`transcript:${videoId}`, 3600, JSON.stringify(errorResult));
      return errorResult;
    }

    // 4. YOUTUBE API SE METADATA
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
        } catch (e) {}
    }

    const finalResult: TranscriptResult = {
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

    // 5. SUCCESS DATA CACHE ME SAVE (7 Din ke liye)
    await redis.setex(`transcript:${videoId}`, 604800, JSON.stringify(finalResult));

    return finalResult;

  } catch (e: any) {
    return { ok: false, error: "Server error." };
  }
}
