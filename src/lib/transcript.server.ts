export type Segment = { start: number; dur: number; text: string };
export type Track = { code: string; name: string; auto: boolean; url: string };
export type TranscriptResult =
  | { ok: true; videoId: string; title: string; author: string; lengthSeconds: number; views: number; tracks: { code: string; name: string; auto: boolean }[]; translatable: { code: string; name: string }[]; lang: string; segments: Segment[] }
  | { ok: false; error: string };

export async function fetchTranscript(videoId: string, lang?: string, tlang?: string): Promise<TranscriptResult> {
  try {
    // Google Translate ka proxy use karke website ko access karenge
    // Ye website ko lagta hai ki request Google se aa rahi hai, Vercel se nahi
    const targetUrl = `https://youtubetotranscript.com/transcript?v=${videoId}`;
    const proxyUrl = `https://translate.google.com/translate?sl=auto&tl=en&u=${encodeURIComponent(targetUrl)}`;

    const response = await fetch(proxyUrl, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      }
    });

    if (!response.ok) {
       return { ok: false, error: "Server busy hai, kripya thodi der baad try karein." };
    }

    const htmlText = await response.text();
    
    // Google Translate ke HTML me se transcript data nikalna
    const segments: Segment[] = [];
    const cleanHtml = htmlText.replace(/\n/g, '').replace(/\r/g, '');
    
    // Data extract karne ka pattern
    const regex1 = /<span[^>]*data-start="([\d.]+)"[^>]*data-duration="([\d.]+)"[^>]*>(.*?)<\/span>/g;
    let match;
    
    while ((match = regex1.exec(cleanHtml)) !== null) {
      const start = parseFloat(match[1]);
      const dur = parseFloat(match[2]);
      let text = match[3].replace(/<[^>]+>/g, '').trim();
      
      if (text) {
        text = text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
        segments.push({ start, dur, text });
      }
    }

    if (segments.length === 0) {
      return { ok: false, error: "Transcript nahi mil paya. Ho sakta hai is video me captions na hon." };
    }

    return {
      ok: true,
      videoId,
      title: "YouTube Video",
      author: "Unknown",
      lengthSeconds: segments[segments.length - 1].start + segments[segments.length - 1].dur,
      views: 0,
      tracks: [{ code: lang || "en", name: "English", auto: false }],
      translatable: [{ code: "en", name: "English" }],
      lang: lang || "en",
      segments
    };

  } catch (e: any) {
    console.error("Fetch Error:", e);
    return { ok: false, error: "Server se connect nahi ho paya. Kripya try karein." };
  }
}
