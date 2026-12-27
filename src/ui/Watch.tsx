import { BlankScript } from './Waiting.tsx';
import { useEffect, useRef, useState } from 'react';
import type { Study, StudyState } from '../lib/study.ts';
import { clockOf } from '../lib/words.ts';
import { youtube } from './Clip.tsx';
import { Pause } from './icons.tsx';

/** The video with its own controls, and under it what is said in it. */
export function Watch({ study, s, videoId }: { study: Study; s: StudyState; videoId?: string }) {
  const box = useRef<HTMLDivElement>(null), rows = useRef<HTMLOListElement>(null), hands = useRef(0), [bad, setBad] = useState(''), id = videoId ?? s.lesson?.sources[0]?.videoId;
  useEffect(() => {
    if (!id) return;
    let player: any, over = false, watch: ReturnType<typeof setInterval> | undefined;
    setBad('');
    youtube().then((YT) => {
      if (over || !box.current) return;
      const el = document.createElement('div');
      box.current.append(el);
      player = new YT.Player(el, {
        host: 'https://www.youtube-nocookie.com', videoId: id, width: '100%', height: '100%',
        playerVars: { start: Math.floor(study.state.time), autoplay: 0, controls: 0, rel: 0, playsinline: 1, disablekb: 1, iv_load_policy: 3 },
        events: {
          onReady: () => {
            if (over) return;
            player.getIframe().title = 'Video';
            study.player = { play: () => player.playVideo(), pause: () => player.pauseVideo(), seek: (t) => player.seekTo(t, true), time: () => player.getCurrentTime() };
            const look = () => { const state = player.getPlayerState?.(); study.watches(player.getCurrentTime?.() || study.state.time, player.getDuration?.() || 0, state === 1 || state === 3); };
            look(); watch = setInterval(look, 250);
          },
          onError: (e: { data: number }) => { if (!over) setBad(e.data === 100 ? 'This video is private or was removed.' : 'YouTube does not let this video play here.'); },
        },
      });
    }, () => !over && setBad('YouTube could not be reached. Check your internet.'));
    return () => { over = true; clearInterval(watch); study.player = null; player?.destroy?.(); box.current?.replaceChildren(); };
  }, [id, study]);

  const moments = s.lesson?.sources[0]?.moments ?? [];
  let now = -1;
  for (let i = 0; i < moments.length && moments[i].start <= s.time + 0.3; i++) now = i;
  // The line that is being said stays in view, unless they are looking for something else.
  useEffect(() => { const l = rows.current, e = l?.children[now] as HTMLElement | undefined; if (!l || !e || Date.now() - hands.current < 6000) return; l.scrollTo({ top: e.offsetTop - l.clientHeight / 3, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, [now]);
  const mine = () => { hands.current = Date.now(); }, toggle = () => (s.playing ? study.act({ act: 'pause' }) : study.act({ act: 'play' }));
  return (
    <section className="watch" aria-label="Your video" inert={!!s.practice}>
      <div className="player">
        <div className="screen" ref={box} />
        {bad && <p className="bad" role="alert">{bad} {id && <a href={`https://www.youtube.com/watch?v=${id}`} target="_blank" rel="noopener noreferrer">Open it on YouTube</a>}</p>}
        <div className="bar">
          <button aria-label={s.playing ? 'Pause the video' : 'Play the video'} disabled={!s.length || !!bad} onClick={toggle}><Pause paused={!s.playing} /></button>
          <span>{clockOf(s.time)}</span>
          <input type="range" aria-label="Place in the video" aria-valuetext={clockOf(s.time)} min={0} max={Math.max(1, Math.floor(s.length))} value={Math.min(s.time, s.length || 1)} step={1} disabled={!s.length} style={{ '--at': `${s.length ? (s.time / s.length) * 100 : 0}%` } as never} onChange={(e) => { study.seek(Number(e.target.value)); }} />
          <span>{clockOf(s.length)}</span>
        </div>
      </div>
      <div className="script">
        <h2>Transcript</h2>
        {!s.lesson ? <BlankScript /> : !moments.length ? <p>This video has no transcript.</p> :
          <ol ref={rows} tabIndex={0} aria-label="Transcript" onWheel={mine} onTouchMove={mine} onPointerDown={mine}>{moments.map((m, i) => {
            const on = s.line?.from === i;
            return <li key={m.id} className={i === now ? 'now' : ''}><button aria-label={`Go to ${clockOf(m.start)}`} onClick={() => study.seek(m.start)}>{clockOf(m.start)}</button><button className={on ? 'mark' : ''} aria-pressed={on} onClick={() => study.choose(on ? null : { page: 0, time: m.start, from: i, to: i, text: m.text, boxes: [] })}>{m.text}</button></li>;
          })}</ol>}
      </div>
    </section>
  );
}
