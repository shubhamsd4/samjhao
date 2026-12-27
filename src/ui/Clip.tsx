import { useEffect, useRef } from 'react';
import type { Tutor } from '../lib/tutor.ts';

declare global { interface Window { YT?: any; onYouTubeIframeAPIReady?: () => void } }
let loading: Promise<any> | null = null;
export const youtube = () => (loading ??= new Promise((ok, no) => {
  if (window.YT?.Player) return ok(window.YT);
  window.onYouTubeIframeAPIReady = () => ok(window.YT);
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  s.onerror = () => { loading = null; no(new Error('YouTube')); };
  document.head.append(s);
}));

/** Plays one part of the video. When it can't be played, the lesson goes on without it. */
export function Clip({ label, id, start, end, tutor, muted }: { label?: string; id: string; start: number; end: number; tutor: Tutor; muted?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let player: any, over = false, watch: ReturnType<typeof setInterval>;
    const done = () => { if (!over) { over = true; clearInterval(watch); player?.pauseVideo?.(); tutor.clipEnded(); } };
    const stuck = setTimeout(done, 12_000);
    let want = !tutor.state.paused;
    const off = tutor.attachClip((paused) => { want = !paused; if (paused) player?.pauseVideo?.(); else player?.playVideo?.(); });
    youtube().then((YT) => {
      if (over || !box.current) return;
      const el = document.createElement('div');
      box.current.append(el);
      player = new YT.Player(el, {
        host: 'https://www.youtube-nocookie.com', videoId: id, width: '100%', height: '100%',
        playerVars: { start: Math.floor(start), end: Math.ceil(end) + 1, autoplay: 1, controls: 0, rel: 0, playsinline: 1, disablekb: 1, iv_load_policy: 3 },
        events: {
          onReady: () => { player.getIframe().title = label ?? 'Video'; if (muted) player.mute(); if (want) player.playVideo(); },
          onStateChange: (e: any) => { if (e.data === 1) clearTimeout(stuck); if (e.data === 0) done(); },
          onError: done,
        },
      });
      watch = setInterval(() => { if (player?.getCurrentTime?.() >= end) done(); }, 200);
    }, done);
    return () => { over = true; clearTimeout(stuck); clearInterval(watch); off(); player?.destroy?.(); };
  }, [id, start, end]);
  return <div className="clip"><div className="screen" ref={box} /></div>;
}
