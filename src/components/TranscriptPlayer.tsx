import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';

type Player = { seekTo: (time: number, ahead: boolean) => void; playVideo: () => void; getCurrentTime: () => number; destroy: () => void };
type YouTubeAPI = { Player: new (element: HTMLElement, options: { videoId: string; playerVars: Record<string, string | number>; events: { onReady: () => void; onError: () => void } }) => Player };
let loading: Promise<YouTubeAPI> | undefined;
function loadPlayer() {
  if (loading) return loading;
  loading = new Promise<YouTubeAPI>((resolve, reject) => {
    if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
      const script = document.createElement('script'); script.src = 'https://www.youtube.com/iframe_api'; document.head.appendChild(script);
    }
    const started = Date.now();
    const timer = window.setInterval(() => {
      const api = (window as Window & { YT?: YouTubeAPI }).YT;
      if (api?.Player) { clearInterval(timer); resolve(api); }
      else if (Date.now() - started > 15000) { clearInterval(timer); loading = undefined; reject(new Error('Player unavailable')); }
    }, 100);
  });
  return loading;
}
export function TranscriptPlayer({ videoId, target, onTime }: { videoId: string; target: { time: number; request: number }; onTime: (time: number) => void }) {
  const container = useRef<HTMLDivElement>(null);
  const player = useRef<Player | null>(null);
  const latest = useRef(target);
  latest.current = target;
  const callback = useRef(onTime); callback.current = onTime;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  useEffect(() => {
    let disposed = false;
    let interval: number | undefined;
    loadPlayer().then(api => {
      if (disposed || !container.current) return;
      const mount = document.createElement('div'); container.current.replaceChildren(mount);
      player.current = new api.Player(mount, {
        videoId,
        playerVars: { playsinline: 1, start: Math.floor(latest.current.time), origin: window.location.origin },
        events: {
          onReady: () => {
            if (disposed) return;
            setReady(true); player.current?.seekTo(latest.current.time, true); player.current?.playVideo();
            interval = window.setInterval(() => { const time = player.current?.getCurrentTime(); if (typeof time === 'number') callback.current(time); }, 300);
          },
          onError: () => setError(true),
        },
      });
    }).catch(() => { if (!disposed) setError(true); });
    return () => { disposed = true; clearInterval(interval); player.current?.destroy(); player.current = null; };
  }, [videoId]);
  useEffect(() => { if (ready) { player.current?.seekTo(target.time, true); player.current?.playVideo(); } }, [target, ready]);
  return <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-muted">
    <div ref={container} className="h-full w-full [&_iframe]:h-full [&_iframe]:w-full" />
    {!ready && !error && <div className="absolute inset-0 grid place-items-center"><Loader2 aria-label="Loading video" className="animate-spin text-primary" /></div>}
    {error && <div className="absolute inset-0 grid place-items-center bg-background p-6 text-center text-sm"><a className="text-primary underline" href={`https://youtu.be/${videoId}?t=${Math.floor(target.time)}`} target="_blank" rel="noreferrer">Playback unavailable here. Watch this moment on YouTube.</a></div>}
  </div>;
}
