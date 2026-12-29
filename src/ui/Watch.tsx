import { BlankScript } from './Waiting.tsx';
import { useEffect, useRef, useState } from 'react';
import { sameChoice, type Study, type StudyState } from '../lib/study.ts';
import { spoken } from '../lib/sentences.ts';
import { LONGEST } from '../../shared/study.ts';
import { clockOf } from '../lib/words.ts';
import { youtube } from './Clip.tsx';
import { FrameIcon, Pause } from './icons.tsx';
import { canSee, Screen } from '../lib/screen.ts';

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
            if (study.wanted !== null) study.player.seek(study.wanted); study.wanted = null;
            const look = () => { const state = player.getPlayerState?.(); study.watches(player.getCurrentTime?.() || study.state.time, player.getDuration?.() || 0, state === 1 || state === 3); };
            look(); watch = setInterval(look, 250);
          },
          onError: (e: { data: number }) => { if (!over) setBad(e.data === 100 ? 'This video is private or was removed.' : 'YouTube does not let this video play here.'); },
        },
      });
    }, () => !over && setBad('YouTube could not be reached. Check your internet.'));
    return () => { over = true; clearInterval(watch); study.player = null; player?.destroy?.(); box.current?.replaceChildren(); };
  }, [id, study]);

  const [sees] = useState(canSee), [snap, setSnap] = useState(false);
  useEffect(() => {
    if (!sees) return;
    const screen = new Screen(), lens = { get live() { return screen.live; }, shot: () => (box.current ? screen.shot(box.current) : Promise.reject(new Error('no video'))) };
    study.lens = lens;
    return () => { if (study.lens === lens) study.lens = null; screen.close(); };
  }, [sees, study]);
  const moments = s.lesson?.sources[0]?.moments ?? [];
  let now = -1;
  for (let i = 0; i < moments.length && moments[i].start <= s.time + 0.3; i++) now = i;
  // The line that is being said stays in view, unless they are looking for something else.
  useEffect(() => { const l = rows.current, e = l?.children[now] as HTMLElement | undefined; if (!l || !e || Date.now() - hands.current < 6000) return; l.scrollTo({ top: e.offsetTop - l.clientHeight / 3, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); }, [now]);
  // The browser's own selection is used here, so pulling, two clicks for a word and a long press on a phone all work as everywhere.
  const pulled = useRef(false), finger = useRef(false), down = useRef(false);
  const take = () => {
    const sel = getSelection(), l = rows.current;
    if (!l || !sel || sel.isCollapsed || !sel.rangeCount) return false;
    const r = sel.getRangeAt(0), all = [...l.querySelectorAll<HTMLElement>('[data-i]')].filter((p) => r.intersectsNode(p)), first = all[0], end = all.at(-1);
    if (!first || !end) return false;
    const until = (p: HTMLElement, node: Node, at: number, other: number) => { if (!p.contains(node)) return other; const x = document.createRange(); x.selectNodeContents(p); x.setEnd(node, at); return x.toString().length; };
    const got = spoken(moments, Number(first.dataset.i), until(first, r.startContainer, r.startOffset, 0), Number(end.dataset.i), until(end, r.endContainer, r.endOffset, end.textContent!.length), LONGEST);
    if (!got) return false;
    sel.removeAllRanges(); study.choose(got);
    return true;
  };
  const takes = useRef(take); takes.current = take;
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const up = () => { if (!down.current) return; down.current = false; if (!finger.current) pulled.current = takes.current(); };
    // With a finger there is no end to wait for, only a moment in which nothing changes any more.
    const changed = () => { clearTimeout(id); if (finger.current) id = setTimeout(() => takes.current(), 900); };
    addEventListener('pointerup', up); document.addEventListener('selectionchange', changed);
    return () => { clearTimeout(id); removeEventListener('pointerup', up); document.removeEventListener('selectionchange', changed); };
  }, []);
  const line = s.line, whole = (i: number) => { const c = spoken(moments, i, 0, i, moments[i].text.length, LONGEST); if (c) study.choose(sameChoice(line, c) ? null : c); };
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
          {sees && <button className="frame" title="Ask about what the video shows now" disabled={!s.length || !!bad || snap} onClick={() => { setSnap(true); void study.look().finally(() => setSnap(false)); }}><FrameIcon /><span>Ask about this frame</span></button>}
        </div>
      </div>
      <div className="script">
        <h2>Transcript</h2>
        {!s.lesson ? <BlankScript /> : !moments.length ? <p>This video has no transcript.</p> :
          <ol ref={rows} tabIndex={0} aria-label="Transcript" onWheel={mine} onTouchMove={mine} onPointerDown={(e) => { mine(); pulled.current = false; down.current = e.button === 0; finger.current = e.pointerType === 'touch'; }} onPointerMove={(e) => { if (e.buttons) mine(); }}>{moments.map((m, i) => {
            const on = !!line && i >= line.from && i <= line.to, a = on && i === line.from ? line.a ?? 0 : 0, b = on && i === line.to ? line.b ?? m.text.length : m.text.length;
            return <li key={m.id} className={i === now ? 'now' : ''}><button aria-label={`Go to ${clockOf(m.start)}`} onClick={() => study.seek(m.start)}>{clockOf(m.start)}</button><div className="piece" role="button" tabIndex={0} data-i={i} aria-pressed={on} onClick={() => { if (!pulled.current) whole(i); }} onKeyDown={(e) => { if (e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); e.stopPropagation(); whole(i); }}>{on ? <>{m.text.slice(0, a)}<mark>{m.text.slice(a, b)}</mark>{m.text.slice(b)}</> : m.text}</div></li>;
          })}</ol>}
      </div>
    </section>
  );
}
