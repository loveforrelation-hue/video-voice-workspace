export type Segment = { start: number; dur: number; text: string };
export type Track = { code: string; name: string; auto: boolean; url: string };
export type TranscriptResult =
  | { ok: true; videoId: string; title: string; author: string; lengthSeconds: number; views: number; tracks: { code: string; name: string; auto: boolean }[]; translatable: { code: string; name: string }[]; lang: string; segments: Segment[] }
  | { ok: false; error: string };

// Yahan humne alag-alag public proxies daale hain jo YouTube ko bypass karte hain
const PROXY_SERVERS = [
  "https://api.allorigins.win/raw?url=",
  "https://corsproxy.io/?",
  "https://api.codetabs.com/v1/proxy?quest="
];

const YOUTUBE_API_URL = "https://www.youtube.com/youtubei/v1/player?prettyPrint=false";

function decode(s: string) {
  return s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ").trim();
}

export async function fetchTranscript(videoId: string, lang?: string, tlang?: string): Promise<TranscriptResult> {
  try {
    let data: any = null;

    // Hum har ek proxy server ko try karenge
    for (const proxy of PROXY_SERVERS) {
      try {
        const targetUrl = encodeURIComponent(YOUTUBE_API_URL);
        const finalUrl = `${proxy}${targetUrl}`;

        const response = await fetch(finalUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "User-Agent": "com.google.android.youtube/19.09.37 (Linux; U; Android 11) gzip", // Fake Android App
          },
          body: JSON.stringify({
            context: {
              client: {
                clientName: "ANDROID",
                clientVersion: "19.09.37",
                androidSdkVersion: 30,
                hl: "en",
              },
            },
            videoId: videoId,
            contentCheckOk: true,
            racyCheckOk: true,
          }),
          signal: AbortSignal.timeout(8000), // 8 seconds timeout
        });

        if (!response.ok) continue; // Agar proxy fail hua toh next try karo

        data = await response.json();
        if (data?.playabilityStatus?.status === "OK") {
          break; // Mil gaya! Ab loop se bahar aa jao
        }
      } catch (err) {
        console.warn(`Proxy ${proxy} failed. Trying next...`);
        continue;
      }
    }

    // Agar sab proxy fail ho gaye
    if (!data) {
      return { ok: false, error: "YouTube block ho gaya hai. Kripya thodi der baad try karein ya koi aur video daalein." };
    }

    if (data?.playabilityStatus?.status !== "OK") {
      return { ok: false, error: "Video private hai ya YouTube ne block kiya hai." };
    }

    // Captions URL nikalna
    const rawCaptions = data?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
    if (rawCaptions.length === 0) {
      return { ok: false, error: "Is video me koi captions/transcript available nahi hai." };
    }

    const track = rawCaptions[0];
    const captionUrl = `${track.baseUrl}${tlang ? `&tlang=${tlang}` : ""}`;

    // Ab caption (XML) ko bhi proxy se fetch karenge
    let xmlData = "";
    for (const proxy of PROXY_SERVERS) {
      try {
        const finalUrl = `${proxy}${encodeURIComponent(captionUrl)}`;
        const res = await fetch(finalUrl, { signal: AbortSignal.timeout(8000) });
        if (res.ok) {
          xmlData = await res.text();
          break;
        }
      } catch (e) {
        continue;
      }
    }

    if (!xmlData) {
      return { ok: false, error: "Transcript download nahi ho paya. Proxy server issue hai." };
    }

    // XML ko parse karna
    const segments: Segment[] = [];
    const p = /<text start="([\d.]+)"(?: dur="([\d.]+)")?[^>]*>([\s\S]*?)<\/text>/g;
    let m: RegExpExecArray | null;
    while ((m = p.exec(xmlData))) {
      const text = decode(m[3] ?? "");
      if (text) segments.push({ start: Number(m[1]), dur: Number(m[2] ?? 0), text });
    }

    if (segments.length === 0) {
      return { ok: false, error: "Transcript empty hai." };
    }

    const d = data.videoDetails ?? {};
    return {
      ok: true,
      videoId,
      title: String(d.title ?? "Unknown Title"),
      author: String(d.author ?? "Unknown Author"),
      lengthSeconds: Number(d.lengthSeconds ?? 0),
      views: Number(d.viewCount ?? 0),
      tracks: [{ code: lang || "en", name: "English", auto: false }],
      translatable: [{ code: "en", name: "English" }],
      lang: lang || "en",
      segments,
    };

  } catch (e: any) {
    console.error(e);
    return { ok: false, error: "Server se connect nahi ho paya. Kripya try karein." };
  }
}
