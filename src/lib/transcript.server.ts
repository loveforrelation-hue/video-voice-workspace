export type Segment = { start: number; dur: number; text: string };
export type Track = { code: string; name: string; auto: boolean; url: string };
export type TranscriptResult =
  | { ok: true; videoId: string; title: string; author: string; lengthSeconds: number; views: number; tracks: { code: string; name: string; auto: boolean }[]; translatable: { code: string; name: string }[]; lang: string; segments: Segment[] }
  | { ok: false; error: string };

export async function fetchTranscript(videoId: string, lang?: string, tlang?: string): Promise<TranscriptResult> {
  try {
    // Hum direct youtubetotranscript.com jaisi site ki API use karenge
    // Ye unka internal API endpoint hai jo unki website chalata hai
    const response = await fetch(`https://youtubetotranscript.com/transcript?v=${videoId}&current_language_code=en`, {
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9'
      }
    });

    if (!response.ok) {
       return { ok: false, error: "Server busy hai, kripya thodi der baad try karein." };
    }

    const htmlText = await response.text();
    
    // HTML se data nikalne ke liye DOM parser use karenge (Vercel supports it)
    // Kyunki HTML me transcript span tags me hota hai
    const cleanHtml = htmlText.replace(/\n/g, '').replace(/\r/g, '');
    
    // Regex se data extract karte hain (Simpler than installing cheerio)
    const segments: Segment[] = [];
    
    // Pattern 1: span tags with data-start
    const regex1 = /<span[^>]*data-start="([\d.]+)"[^>]*data-duration="([\d.]+)"[^>]*>(.*?)<\/span>/g;
    let match;
    
    while ((match = regex1.exec(cleanHtml)) !== null) {
      const start = parseFloat(match[1]);
      const dur = parseFloat(match[2]);
      let text = match[3].replace(/<[^>]+>/g, '').trim();
      
      if (text) {
        // HTML entities decode karo
        text = text.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
        segments.push({ start, dur, text });
      }
    }

    // Agar pattern 1 se nahi mila, toh purana tarika (script json se) try karo
    if (segments.length === 0) {
       // Some sites JSON data inject karti hain HTML me
       const jsonMatch = cleanHtml.match(/var transcriptData = (\[.*?\]);/s);
       if (jsonMatch) {
           try {
               const parsed = JSON.parse(jsonMatch[1]);
               parsed.forEach((item: any) => {
                   segments.push({
                       start: item.start,
                       dur: item.duration,
                       text: item.text
                   });
               });
           } catch (e) {}
       }
    }

    if (segments.length === 0) {
      return { ok: false, error: "Transcript nahi mil paya. Ho sakta hai is video me captions na hon." };
    }

    // Basic metadata extract karne ki koshish karo HTML se
    let title = "YouTube Video";
    const titleMatch = cleanHtml.match(/<title>(.*?)<\/title>/);
    if (titleMatch) title = titleMatch[1].replace(" - YouTube Transcript", "").trim();

    return {
      ok: true,
      videoId,
      title,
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
