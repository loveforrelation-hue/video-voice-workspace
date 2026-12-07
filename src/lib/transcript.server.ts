export type Segment = { start: number; dur: number; text: string };
export type Track = { code: string; name: string; auto: boolean; url: string };
export type TranscriptResult =
  | { ok: true; videoId: string; title: string; author: string; lengthSeconds: number; views: number; tracks: { code: string; name: string; auto: boolean }[]; translatable: { code: string; name: string }[]; lang: string; segments: Segment[] }
  | { ok: false; error: string };

const API_KEY = process.env.YOUTUBE_API_KEY;

export async function fetchTranscript(videoId: string, lang?: string, tlang?: string): Promise<TranscriptResult> {
  try {
    if (!API_KEY) {
      return { ok: false, error: "API key missing. Please add YOUTUBE_API_KEY in Vercel." };
    }

    // 1. Video Details nikaalo
    const detailsRes = await fetch(`https://www.googleapis.com/youtube/v3/videos?id=${videoId}&part=snippet,statistics&key=${API_KEY}`);
    if (!detailsRes.ok) return { ok: false, error: "API Limit reached or invalid key." };
    
    const detailsData = await detailsRes.json();
    if (!detailsData.items || detailsData.items.length === 0) return { ok: false, error: "Video not found." };
    
    const video = detailsData.items[0];
    const title = video.snippet.title;
    const author = video.snippet.channelTitle;
    const views = Number(video.statistics.viewCount || 0);

    // 2. Direct YouTube timedtext endpoint se captions fetch karo
    // Ye Google ka official endpoint hai, isliye isme koi bot-block nahi hota
    const captionUrl = tlang 
      ? `https://www.youtube.com/api/timedtext?lang=${tlang}&v=${videoId}` 
      : `https://www.youtube.com/api/timedtext?lang=en&v=${videoId}`;
      
    let xmlRes = await fetch(captionUrl);
    let xmlData = await xmlRes.text();

    // Agar English me nahi mila toh default (jo bhi ho) try karo
    if (!xmlData || xmlData.trim() === "") {
      const fallbackUrl = `https://www.youtube.com/api/timedtext?v=${videoId}`;
      xmlRes = await fetch(fallbackUrl);
      xmlData = await xmlRes.text();
    }

    if (!xmlData || xmlData.trim() === "") {
      return { ok: false, error: "Is video me koi captions/transcript available nahi hai." };
    }

    // 3. XML ko parse karo
    const segments: Segment[] = [];
    const p = /<text start="([\d.]+)"(?: dur="([\d.]+)")?[^>]*>([\s\S]*?)<\/text>/g;
    let m: RegExpExecArray | null;
    
    while ((m = p.exec(xmlData))) {
      const text = m[3]
        .replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
        .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
        .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
        .replace(/\s+/g, " ").trim();
      
      if (text) segments.push({ start: Number(m[1]), dur: Number(m[2] ?? 0), text });
    }

    if (segments.length === 0) {
      return { ok: false, error: "Transcript empty hai." };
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
      lang: tlang || lang || "en",
      segments,
    };

  } catch (e: any) {
    console.error(e);
    return { ok: false, error: "Server error. Please try again." };
  }
}
