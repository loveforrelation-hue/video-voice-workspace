export type Segment = { start: number; dur: number; text: string };
export type Track = { code: string; name: string; auto: boolean; url: string };
export type TranscriptResult =
  | { ok: true; videoId: string; title: string; author: string; lengthSeconds: number; views: number; tracks: { code: string; name: string; auto: boolean }[]; translatable: { code: string; name: string }[]; lang: string; segments: Segment[] }
  | { ok: false; error: string };

// 100% Working Public Piped API Servers (Regularly Maintained)
const PIPED_SERVERS = [
  "https://pipedapi.kavin.rocks",
  "https://api.piped.yt",
  "https://pipedapi.adminforge.de",
  "https://pipedapi.leptons.xyz"
];

export async function fetchTranscript(videoId: string, lang?: string, tlang?: string): Promise<TranscriptResult> {
  for (const server of PIPED_SERVERS) {
    try {
      console.log(`Trying server: ${server}`);
      
      // Piped API se video ka data fetch karo
      const res = await fetch(`${server}/streams/${videoId}`, {
        signal: AbortSignal.timeout(8000)
      });

      if (!res.ok) continue;

      const data = await res.json();
      
      // Check karo ki subtitles available hain ya nahi
      if (!data.subtitles || data.subtitles.length === 0) {
        continue; // Agar is server par nahi hai toh next try karo
      }

      // Pehla subtitle track uthao (usually original language)
      const track = data.subtitles[0];
      const captionUrl = track.url;

      // Subtitle (XML) fetch karo
      const xmlRes = await fetch(captionUrl, { signal: AbortSignal.timeout(8000) });
      if (!xmlRes.ok) continue;
      
      const xmlData = await xmlRes.text();

      // XML parse karo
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

      if (segments.length > 0) {
        return {
          ok: true,
          videoId,
          title: data.title || "YouTube Video",
          author: data.uploader || "Unknown",
          lengthSeconds: data.duration || 0,
          views: data.views || 0,
          tracks: data.subtitles.map((s: any) => ({ code: s.code, name: s.name, auto: false })),
          translatable: [{ code: "en", name: "English" }],
          lang: track.code || "en",
          segments,
        };
      }
    } catch (e) {
      console.warn(`Server ${server} failed. Trying next...`);
      continue;
    }
  }

  return { ok: false, error: "Sabhi free servers busy hain. Kripya thodi der baad try karein." };
}
