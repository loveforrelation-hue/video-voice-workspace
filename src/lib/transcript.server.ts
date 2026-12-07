export type Segment = { start: number; dur: number; text: string };
export type Track = { code: string; name: string; auto: boolean; url: string };
export type TranscriptResult =
  | { ok: true; videoId: string; title: string; author: string; lengthSeconds: number; views: number; tracks: { code: string; name: string; auto: boolean }[]; translatable: { code: string; name: string }[]; lang: string; segments: Segment[] }
  | { ok: false; error: string };

// Yahan tera Cloudflare Worker ka URL daal diya hai
const PROXY_URL = "https://yt-transcript-api.loveforrelation.workers.dev";

export async function fetchTranscript(videoId: string, lang?: string, tlang?: string): Promise<TranscriptResult> {
  try {
    console.log("Fetching from Cloudflare Worker...");
    
    // 1. Cloudflare Worker se video ka data mangwao
    const proxyRes = await fetch(`${PROXY_URL}?videoId=${videoId}`);
    if (!proxyRes.ok) {
      return { ok: false, error: "Proxy server error. Please try again." };
    }
    
    const data = await proxyRes.json();

    // Check karo ki YouTube ne koi error toh nahi diya
    if (data?.playabilityStatus?.status !== "OK") {
      const reason = data?.playabilityStatus?.reason || "Video is private or blocked.";
      return { ok: false, error: `YouTube Error: ${reason}` };
    }

    // 2. Captions (Transcript) ka URL nikaalo
    const rawCaptions = data?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
    if (rawCaptions.length === 0) {
      return { ok: false, error: "Is video me koi captions/transcript available nahi hai." };
    }

    // Jo language chahiye wo dhoondo, warna pehli utha lo
    const track = rawCaptions.find((t: any) => t.languageCode === lang) || rawCaptions[0];
    const captionUrl = `${track.baseUrl}${tlang ? `&tlang=${tlang}` : ""}`;

    console.log("Fetching captions from:", captionUrl);

    // 3. Captions (XML) fetch karo (Ye link pehle se public hota hai, block nahi hota)
    const xmlRes = await fetch(captionUrl);
    if (!xmlRes.ok) {
        return { ok: false, error: "Transcript download nahi ho paya." };
    }
    
    const xmlData = await xmlRes.text();

    if (!xmlData || xmlData.trim() === "") {
      return { ok: false, error: "Transcript empty hai." };
    }

    // 4. XML ko parse karo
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
      
      if (text) {
        segments.push({ start: Number(m[1]), dur: Number(m[2] ?? 0), text });
      }
    }

    if (segments.length === 0) {
      return { ok: false, error: "Transcript is empty or could not be parsed." };
    }

    const d = data.videoDetails ?? {};
    return {
      ok: true,
      videoId,
      title: String(d.title ?? "YouTube Video"),
      author: String(d.author ?? "Unknown"),
      lengthSeconds: Number(d.lengthSeconds ?? 0),
      views: Number(d.viewCount ?? 0),
      tracks: rawCaptions.map((t: any) => ({ 
          code: t.languageCode, 
          name: t.name?.simpleText || t.languageCode, 
          auto: t.kind === 'asr' 
      })),
      translatable: [{ code: "en", name: "English" }],
      lang: lang || track.languageCode,
      segments
    };

  } catch (e: any) {
    console.error("Fetch Error:", e);
    return { ok: false, error: "Server se connect nahi ho paya." };
  }
}
