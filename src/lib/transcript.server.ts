export type Segment = { start: number; dur: number; text: string };
export type Track = { code: string; name: string; auto: boolean; url: string };
export type TranscriptResult =
  | { ok: true; videoId: string; title: string; author: string; lengthSeconds: number; views: number; tracks: { code: string; name: string; auto: boolean }[]; translatable: { code: string; name: string }[]; lang: string; segments: Segment[] }
  | { ok: false; error: string };

const RAPIDAPI_KEY = process.env["RAPIDAPI_KEY"];
const RAPIDAPI_HOST = "youtube-transcript-api.p.rapidapi.com";

function decode(s: string) {
  return s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n: string) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, " ").trim();
}

export function parseXml(xml: string): Segment[] {
  const out: Segment[] = [];
  const p = /<p t="(\d+)"(?: d="(\d+)")?[^>]*>([\s\S]*?)<\/p>/g;
  let m: RegExpExecArray | null;
  while ((m = p.exec(xml))) {
    const text = decode(m[3] ?? "");
    if (text) out.push({ start: Number(m[1]) / 1000, dur: Number(m[2] ?? 0) / 1000, text });
  }
  if (out.length) return out;
  const t = /<text start="([\d.]+)"(?: dur="([\d.]+)")?[^>]*>([\s\S]*?)<\/text>/g;
  while ((m = t.exec(xml))) {
    const text = decode(m[3] ?? "");
    if (text) out.push({ start: Number(m[1]), dur: Number(m[2] ?? 0), text });
  }
  return out;
}

const CLIENTS = [
  { ua: "com.google.android.youtube/20.10.38 (Linux; U; Android 14)", client: { clientName: "ANDROID", clientVersion: "20.10.38", androidSdkVersion: 34, hl: "en" } },
  { ua: "com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X)", client: { clientName: "IOS", clientVersion: "20.10.4", deviceMake: "Apple", deviceModel: "iPhone16,2", osName: "iPhone", osVersion: "18.3.2.22D82", hl: "en" } },
  { ua: "com.google.android.apps.youtube.vr.oculus/1.62.27 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip", client: { clientName: "ANDROID_VR", clientVersion: "1.62.27", deviceMake: "Oculus", deviceModel: "Quest 3", androidSdkVersion: 32, osName: "Android", osVersion: "12L", hl: "en" } },
];

async function player(videoId: string, c: (typeof CLIENTS)[number]): Promise<any> {
  const r = await fetch("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": c.ua },
    body: JSON.stringify({ context: { client: c.client }, videoId, contentCheckOk: true, racyCheckOk: true }),
    signal: AbortSignal.timeout(6000),
  });
  const j = (await r.json()) as any;
  if (j?.playabilityStatus?.status !== "OK" || !j.captions) throw j;
  return j;
}

// Ask several YouTube clients at once and use the first one that returns captions — fast, and survives one client being blocked.
async function getPlayer(videoId: string): Promise<any> {
  try {
    return await Promise.any(CLIENTS.map((c) => player(videoId, c)));
  } catch (e: any) {
    const last = (e?.errors ?? []).find((x: any) => x?.playabilityStatus) ?? e?.errors?.[0];
    if (last?.playabilityStatus?.status === "OK") return last;
    if (last?.playabilityStatus) return last;
    // second attempt once, sequential, in case of a transient network error
    for (const c of CLIENTS) { try { return await player(videoId, c); } catch (x: any) { if (x?.playabilityStatus) return x; } }
    throw e;
  }
}

const cache = new Map<string, { at: number; j: any }>();

async function fetchFromYouTube(videoId: string, lang?: string, tlang?: string): Promise<TranscriptResult> {
  try {
    let j = cache.get(videoId)?.at && Date.now() - cache.get(videoId)!.at < 30 * 60_000 ? cache.get(videoId)!.j : null;
    if (!j) j = await getPlayer(videoId);
    const st = j?.playabilityStatus;
    if (st?.status !== "OK") {
      const reason = String(st?.reason ?? "");
      if (j?.videoDetails?.isLive || /live/i.test(reason)) return { ok: false, error: "This live stream has no transcript yet. Try again after the stream ends." };
      if (/not a bot/i.test(reason)) { cache.delete(videoId); return { ok: false, error: "YouTube is temporarily blocking our server for this video. Please try again in a few minutes, or try another video." }; }
      if (st?.status === "LOGIN_REQUIRED" && /private/i.test(reason)) return { ok: false, error: "This video is private." };
      if (st?.status === "LOGIN_REQUIRED" && /age|inappropriate/i.test(reason)) return { ok: false, error: "This video is age-restricted on YouTube, so its transcript can't be loaded." };
      if (st?.status === "LOGIN_REQUIRED") return { ok: false, error: "YouTube asked for sign-in for this video, so its transcript can't be loaded right now. Please try again shortly." };
      return { ok: false, error: reason ? `YouTube says: ${reason}` : "This video was not found or is private." };
    }
    if (cache.size > 300) cache.clear();
    cache.set(videoId, { at: Date.now(), j });
    const raw = (j.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? []) as any[];
    if (!raw.length) return { ok: false, error: "This video has no captions or transcript available." };
    const tracks: Track[] = raw.map((t) => ({ code: String(t.languageCode), name: String(t.name?.runs?.[0]?.text ?? t.name?.simpleText ?? t.languageCode), auto: t.kind === "asr", url: String(t.baseUrl) }));
    const translatable = ((j.captions?.playerCaptionsTracklistRenderer?.translationLanguages ?? []) as any[]).map((l) => ({ code: String(l.languageCode), name: String(l.languageName?.runs?.[0]?.text ?? l.languageName?.simpleText ?? l.languageCode) }));
    // Auto-detect the spoken language: YouTube's auto-generated (asr) track is in the video's own language.
    const spoken = tracks.find((t) => t.auto)?.code;
    const track = tracks.find((t) => t.code === lang)
      ?? (spoken ? tracks.find((t) => t.code === spoken && !t.auto) ?? tracks.find((t) => t.code === spoken) : undefined)
      ?? tracks.find((t) => !t.auto) ?? tracks[0]!;
    let url = track.url;
    if (tlang) url += `&tlang=${encodeURIComponent(tlang)}`;
    const xml = await (await fetch(url, { signal: AbortSignal.timeout(8000) })).text();
    const segments = parseXml(xml);
    if (!segments.length) return { ok: false, error: "The transcript could not be loaded. Please try again." };
    const d = j.videoDetails ?? {};
    return {
      ok: true, videoId, title: String(d.title ?? ""), author: String(d.author ?? ""),
      lengthSeconds: Number(d.lengthSeconds ?? 0), views: Number(d.viewCount ?? 0),
      tracks: tracks.map(({ code, name, auto }) => ({ code, name, auto })), translatable,
      lang: tlang ?? track.code, segments,
    };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Could not connect to YouTube. Please try again in a moment." };
  }
}

// Optional paid backup: only used when a RAPIDAPI_KEY secret is configured.
async function fetchFromRapidAPI(videoId: string, lang?: string): Promise<TranscriptResult> {
  const key = RAPIDAPI_KEY;
  if (!key) return { ok: false, error: "API key missing. Please configure RAPIDAPI_KEY." };
  try {
    const response = await fetch(`https://${RAPIDAPI_HOST}/youtube/transcript?videoId=${videoId}&lang=${lang || "en"}`, {
      method: "GET",
      headers: { "X-RapidAPI-Key": key, "X-RapidAPI-Host": RAPIDAPI_HOST },
    });
    if (!response.ok) return { ok: false, error: "YouTube is temporarily blocking our server. Please try again in a moment." };
    const data = await response.json();
    const rawSegments = data.transcript || data.segments || data.data || [];
    if (!rawSegments.length) return { ok: false, error: "No transcript available for this video." };
    const segments: Segment[] = rawSegments.map((seg: any) => ({
      start: Number(seg.start ?? (Number(seg.offset) || 0) / 1000),
      dur: Number(seg.dur ?? (Number(seg.duration) || 0) / 1000),
      text: String(seg.text ?? ""),
    }));
    return {
      ok: true, videoId, title: String(data.title ?? "YouTube Video"), author: String(data.author ?? "Unknown"),
      lengthSeconds: Number(data.lengthSeconds ?? 0), views: Number(data.views ?? 0),
      tracks: [{ code: lang || "en", name: "English", auto: false }],
      translatable: [{ code: "en", name: "English" }],
      lang: lang || "en", segments,
    };
  } catch (e) {
    console.error(e);
    return { ok: false, error: "Could not connect to transcript service. Please try again." };
  }
}

export async function fetchTranscript(videoId: string, lang?: string, tlang?: string): Promise<TranscriptResult> {
  const result = await fetchFromYouTube(videoId, lang, tlang);
  if (result.ok || !RAPIDAPI_KEY) return result;
  return fetchFromRapidAPI(videoId, tlang ?? lang);
}
