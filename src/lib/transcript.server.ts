export type Segment = { start: number; dur: number; text: string };
export type Track = { code: string; name: string; auto: boolean; url: string };
export type TranscriptResult =
  | { ok: true; videoId: string; title: string; author: string; lengthSeconds: number; views: number; tracks: { code: string; name: string; auto: boolean }[]; translatable: { code: string; name: string }[]; lang: string; segments: Segment[] }
  | { ok: false; error: string };

// Free Invidious API Servers List (Backup ke liye)
const INVIDIOUS_SERVERS = [
  "https://inv.nadeko.net",
  "https://invidious.nerdvpn.de",
  "https://yewtu.be",
  "https://invidious.f5.si",
];

async function getTranscriptFromInvidious(videoId: string): Promise<Segment[] | null> {
  for (const server of INVIDIOUS_SERVERS) {
    try {
      // Pehle video ki details nikalte hain taaki captions ka URL mile
      const detailsRes = await fetch(`${server}/api/v1/videos/${videoId}`, { signal: AbortSignal.timeout(5000) });
      if (!detailsRes.ok) continue;
      
      const details = await detailsRes.json();
      const captions = details.captions;
      
      if (!captions || captions.length === 0) continue; // Agar is server par captions nahi mile toh next server try karo

      // Jo pehla caption track mile use utha lete hain (usually English ya original language)
      const captionUrl = captions[0].url;
      
      // Caption URL se data fetch karo
      const captionsRes = await fetch(captionUrl, { signal: AbortSignal.timeout(5000) });
      if (!captionsRes.ok) continue;
      
      const xml = await captionsRes.text();
      
      // XML ko parse karke segments banate hain
      const segments: Segment[] = [];
      const p = /<text start="([\d.]+)"(?: dur="([\d.]+)")?[^>]*>([\s\S]*?)<\/text>/g;
      let m: RegExpExecArray | null;
      while ((m = p.exec(xml))) {
        const text = m[3].replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
        if (text) {
          segments.push({ start: Number(m[1]), dur: Number(m[2] ?? 0), text });
        }
      }
      
      if (segments.length > 0) return segments; // Mil gaya! Loop break
    } catch (e) {
      console.warn(`Server failed: ${server}`);
      continue; // Agar ye server fail hua, toh next try karo
    }
  }
  return null; // Sab servers fail ho gaye
}

export async function fetchTranscript(videoId: string, lang?: string, tlang?: string): Promise<TranscriptResult> {
  try {
    const segments = await getTranscriptFromInvidious(videoId);

    if (!segments || segments.length === 0) {
      return { ok: false, error: "Transcript could not be loaded. YouTube or our free servers are temporarily down. Please try another video." };
    }

    // Basic metadata generate karte hain kyunki Invidious se sab nahi milta har baar
    return {
      ok: true,
      videoId,
      title: "YouTube Video",
      author: "Unknown",
      lengthSeconds: 0,
      views: 0,
      tracks: [{ code: lang || "en", name: "English", auto: false }],
      translatable: [{ code: "en", name: "English" }],
      lang: lang || "en",
      segments
    };

  } catch (e: any) {
    console.error("Fetch Error:", e);
    return { ok: false, error: "Could not connect to YouTube. Please try again in a moment." };
  }
}
