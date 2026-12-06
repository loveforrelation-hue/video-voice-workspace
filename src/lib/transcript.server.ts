export type Segment = { start: number; dur: number; text: string };
export type Track = { code: string; name: string; auto: boolean; url: string };
export type TranscriptResult =
  | { ok: true; videoId: string; title: string; author: string; lengthSeconds: number; views: number; tracks: { code: string; name: string; auto: boolean }[]; translatable: { code: string; name: string }[]; lang: string; segments: Segment[] }
  | { ok: false; error: string };

const RAPIDAPI_HOST = "youtube-transcript-api.p.rapidapi.com"; // Agar host alag ho toh yahan badalna

function decode(s: string) {
  return s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ").trim();
}

export function parseXml(xml: string): Segment[] {
  return Array.from(xml.matchAll(/<(p|text)\b([^>]*)>([\s\S]*?)<\/\1>/g), ([, tag, attrs = "", text = ""]) => {
    const attr = (name: string) => Number(attrs.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1] ?? 0);
    const scale = tag === "p" ? 1000 : 1;
    return { start: attr(tag === "p" ? "t" : "start") / scale, dur: attr(tag === "p" ? "d" : "dur") / scale, text: decode(text) };
  }).filter(segment => segment.text.length > 0);
}

export async function fetchTranscript(videoId: string, lang?: string, tlang?: string): Promise<TranscriptResult> {
  const RAPIDAPI_KEY = process.env['RAPIDAPI_KEY'];
  try {
    if (!RAPIDAPI_KEY) {
      return { ok: false, error: "API key missing. Please configure RAPIDAPI_KEY." };
    }

    // RapidAPI se transcript maangte hain
    const response = await fetch(`https://${RAPIDAPI_HOST}/youtube/transcript?videoId=${videoId}&lang=${lang || 'en'}`, {
      method: 'GET',
      headers: {
        'X-RapidAPI-Key': RAPIDAPI_KEY,
        'X-RapidAPI-Host': RAPIDAPI_HOST
      }
    });

    if (!response.ok) {
       const errText = await response.text();
       console.error("RapidAPI Error:", errText);
       // Fallback: Agar specific language me nahi mila, toh 'en' try karein
       if (lang && lang !== 'en') {
          return fetchTranscript(videoId, 'en', tlang);
       }
       return { ok: false, error: "YouTube is temporarily blocking our server. Please try again in a moment." };
    }

    const data = await response.json();

    // RapidAPI ka response format check karna
    // Zyadatar APIs ke response me 'transcript' ya 'segments' hota hai
    const rawSegments = data.transcript || data.segments || data.data || [];
    
    if (!rawSegments || rawSegments.length === 0) {
        return { ok: false, error: "No transcript available for this video." };
    }

    // Segments ko format karna
    const segments: Segment[] = rawSegments.map((seg: any) => ({
        start: seg.start || seg.offset / 1000 || 0,
        dur: seg.dur || seg.duration / 1000 || 0,
        text: seg.text || ""
    }));

    // Metadata nikalna (agar API de rahi hai toh)
    const title = data.title || "YouTube Video";
    const author = data.author || "Unknown";
    const lengthSeconds = data.lengthSeconds || 0;
    const views = data.views || 0;
    
    // Default tracks (RapidAPI hamesha multiple tracks nahi deta)
    const tracks = [{ code: lang || "en", name: "English", auto: false }];
    const translatable = [{ code: "en", name: "English" }];

    return {
      ok: true,
      videoId,
      title,
      author,
      lengthSeconds,
      views,
      tracks,
      translatable,
      lang: lang || "en",
      segments
    };

  } catch (e: any) {
    console.error("Fetch Error:", e);
    return { ok: false, error: "Could not connect to transcript service. Please try again." };
  }
}
