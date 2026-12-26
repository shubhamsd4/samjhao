import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import type { TeacherId } from '../../shared/teachers.ts';
import { api } from '../lib/api.ts';
import { Mouth } from '../lib/mouth.ts';
import { shown, type Page } from '../lib/page.ts';
import { langTag, words } from '../lib/words.ts';
import { SHUT } from '../lib/lips.ts';
import { LOOKS, Portrait } from './Face.tsx';
import type { Hello } from './hello.ts';
import { Pause } from './icons.tsx';
import './scene.css';

const INK = '#17132e', RED = '#e2502b', BLUE = '#2f22c9', line = { stroke: INK, strokeWidth: 7, strokeLinejoin: 'round', strokeLinecap: 'round' } as const;
/** Where each promise is named: next to the place in the picture where it happens. In the order of `page.can`. */
const PLACE = [[173, 40], [640, 40], [1082, 40], [200, 588], [620, 588], [1060, 588]];

/** The learner is a boy, so he always has a man's voice, and never the voice of the one teaching. Hindi and Hinglish have different speakers for Kabir, so each lends the other its own. */
const kidVoice = (who: TeacherId, lang: string): [lang: string, voice: TeacherId] => (who !== 'kabir' ? [lang, 'kabir'] : lang === 'hinglish' ? ['hi', 'kabir'] : lang === 'hi' ? ['hinglish', 'kabir'] : [lang, 'rao']);

const Bars = ({ x, y, n, color }: { x: number; y: number; n: number; color: string }) => <g className="bars-in" stroke={color} strokeWidth="7" strokeLinecap="round">{Array.from({ length: n }, (_, i) => { const h = [10, 20, 14, 24, 12, 18][i % 6]; return <path key={i} style={{ '--i': i } as CSSProperties} d={`M${x + i * 14} ${y - h}V${y + h}`} />; })}</g>;
const Ball = ({ x, y, r }: { x: number; y: number; r: number }) => <><circle cx={x} cy={y} r={r} fill="#c9372c" stroke={INK} strokeWidth={r / 5 + 1.5} /><path d={`M${x - r * .35} ${y - r * .75}Q${x + r * .15} ${y} ${x - r * .35} ${y + r * .75}M${x + r * .1} ${y - r * .8}Q${x + r * .6} ${y} ${x + r * .1} ${y + r * .8}`} fill="none" stroke="#fff" strokeWidth={r / 8 + .5} strokeDasharray={`${r / 6 + 1}`} /></>;

/** One question, and everything the app does with it. You throw a ball up in a moving train. On your page the ball has no speed, so in your drawing it falls behind you.
 *  The teacher sees that, draws what really happens, and puts it right when you ask. It moves once when it is first seen, and can be heard in the chosen teacher's voice. */
export function Scene({ who, lang, page, hello }: { who: TeacherId; lang: string; page: Page; hello: Hello }) {
  const box = useRef<HTMLDivElement>(null), sound = useRef<HTMLAudioElement>(null), lips = useRef(new Mouth()), turn = useRef(0), open = useRef(0);
  const [on, setOn] = useState(false), [heard, setHeard] = useState(false), [at, setAt] = useState<'off' | 'wait' | 0 | 1 | 2>('off'), [failed, setFailed] = useState(false), [paused, setPaused] = useState(false);
  const shape = useCallback(() => (sound.current?.paused === false ? lips.current.shape() : SHUT), []);
  const t = words(lang), mine = page.by[who], look = LOOKS[who], playing = typeof at === 'number', talk = [mine.before, page.cut, mine.answer];
  const stop = () => { turn.current++; sound.current?.pause(); setPaused(false); setAt('off'); };
  useEffect(() => {
    const eye = new IntersectionObserver(([e]) => { if (!e.isIntersecting) stop(); else if (e.intersectionRatio >= 0.45) setOn(true); }, { threshold: [0, 0.45] });
    eye.observe(box.current!);
    return () => { eye.disconnect(); turn.current++; };
  }, []);
  // Another choice, or a teacher saying hello, ends the talk.
  useEffect(() => { stop(); setHeard(false); setFailed(false); }, [who, lang]);
  useEffect(() => { if (hello.talking) stop(); }, [hello.talking]);
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    const move = () => { open.current = sound.current!.paused ? 0 : lips.current.open(); box.current?.style.setProperty('--loud', open.current.toFixed(2)); const a = sound.current!; box.current?.style.setProperty('--done', (((at as number) + (a.duration ? a.currentTime / a.duration : 0)) / 3).toFixed(3)); id = requestAnimationFrame(move); };
    move();
    return () => { cancelAnimationFrame(id); open.current = 0; };
  }, [playing, at]);
  // Words are longer in some languages, so each is made small enough for its place.
  useLayoutEffect(() => {
    const fit = () => box.current?.querySelectorAll<SVGTextElement>('[data-fit]').forEach((x) => { x.style.fontSize = ''; const w = x.getComputedTextLength(), most = Number(x.dataset.fit); if (w > most) x.style.fontSize = `${parseFloat(getComputedStyle(x).fontSize) * most / w}px`; });
    fit(); document.fonts.ready.then(fit);
  }, [page, lang]);

  const play = async () => {
    if (at === 'wait') return stop();
    // A pause keeps the place, even in the middle of a word.
    if (playing) { const a = sound.current!; if (paused) a.play().catch(stop); else a.pause(); return setPaused(!paused); }
    hello.hush(); setFailed(false); setAt('wait');
    const me = ++turn.current, a = sound.current!, urls: string[] = [];
    a.play().catch(() => {}); // Browsers allow sound only from inside a tap.
    const clips = talk.map((x, i) => api.speech(x, ...(i === 1 ? kidVoice(who, lang) : [lang, who] as const)).then((s) => s.whole).then((b) => { const u = URL.createObjectURL(b); urls.push(u); return u; }));
    clips.forEach((c) => c.catch(() => {}));
    try {
      for (const i of [0, 1, 2] as const) {
        a.src = await clips[i];
        if (me !== turn.current) return;
        await a.play(); lips.current.follow(a); setHeard(true); setAt(i);
        // The teacher is cut off before the end of the sentence.
        await new Promise<void>((done) => { const look = () => { if (me !== turn.current || a.ended || a.currentTime > a.duration - (i ? 0 : 0.25)) done(); else setTimeout(look, 30); }; look(); });
        if (me !== turn.current) return;
      }
    } catch { if (me === turn.current) setFailed(true); }
    finally { Promise.allSettled(clips).then(() => urls.forEach((u) => URL.revokeObjectURL(u))); if (me === turn.current) setAt('off'); }
  };
  const label = at === 'wait' ? t.thinking : paused ? t.carryOn : playing ? t.pause : heard ? page.again : page.hear;
  return (
    <div className={`scene${on ? ' on' : ''}${playing ? ` playing at-${at}` : ''}${paused ? ' paused' : ''}`} ref={box}>
      <div className="hear">
        <button onClick={play} aria-label={label} title={label} aria-busy={at === 'wait'}><svg className="ring-on" viewBox="0 0 64 64" aria-hidden><circle cx="32" cy="32" r="30" /><circle cx="32" cy="32" r="30" pathLength={1} /></svg><Pause paused={at === 'off' || paused} /></button>
        <p aria-live="polite"><span>{playing ? <>{at !== 1 && <b>{t.named(who)} </b>}{shown(talk[at], lang)}</> : failed ? t.again : page.lead}</span></p>
        <audio ref={sound} preload="none" />
      </div>
      <svg viewBox="0 8 1240 616" role="img" aria-label={page.can.join('. ')}>
        {/* The learner */}
        <g>
          <path d="M20 560 C20 432 66 398 150 392 C234 398 280 432 280 560Z" fill="#2f22c9" {...line} />
          <path d="M122 340H178V398C172 426 128 426 122 398Z" fill="#a9693f" />
          <circle cx="84" cy="296" r="15" fill="#a9693f" /><circle cx="216" cy="296" r="15" fill="#a9693f" />
          <path d="M84 280C84 226 112 208 150 208S216 226 216 280C216 344 188 378 150 378S84 344 84 280Z" fill="#c68552" />
          <path d="M78 290C68 214 98 172 156 176C218 172 236 222 222 290C214 256 202 244 188 236C160 254 118 252 98 244C88 256 82 270 78 290Z" fill="#2b1a1a" />
          <g className="blink"><ellipse cx="138" cy="292" rx="8" ry="10" fill={INK} /><ellipse cx="190" cy="292" rx="8" ry="10" fill={INK} /></g>
          <path d="M116 268Q130 260 144 267M172 267Q186 260 198 268" fill="none" stroke="#2b1a1a" strokeWidth="6" strokeLinecap="round" />
          <path d="M160 302q8 14 -3 18" fill="none" stroke="#a9693f" strokeWidth="6" strokeLinecap="round" />
          <ellipse className="lips" cx="158" cy="345" rx="16" ry="12" fill="#5a1a22" />
        </g>
        <g className="bubble"><path d="M46 70H300Q328 70 328 98V132Q328 160 300 160H254L226 190L228 160H46Q18 160 18 132V98Q18 70 46 70Z" fill={BLUE} /><text x="40" y="130" data-fit="132" className="wait" fill="#fff">{page.wait}</text><g className="learner"><Bars x={190} y={115} n={9} color="#fff" /></g></g>

        {/* The screen: what really happens in the train */}
        <path className="sight" d="M398 88L262 350L392 520Z" fill="#fff" />
        <path d="M560 440H680L696 530H544Z" fill="#8f8ca3" {...line} />
        <rect x="370" y="80" width="520" height="386" rx="28" fill={INK} /><rect x="386" y="96" width="488" height="354" rx="16" fill="#fff" />
        <path className="rush" d="M400 176H428M400 226H418M400 276H428" stroke={INK} strokeWidth="6" strokeLinecap="round" />
        <path d="M400 398H862" stroke="#a5683a" strokeWidth="12" strokeLinecap="round" />
        <path d="M446 176Q446 140 482 140H770Q824 140 836 250L842 330Q844 366 810 366H482Q446 366 446 330Z" fill="#9bd0ff" {...line} />
        <path d="M466 184Q466 164 486 164H756Q776 164 776 184V318H466Z" fill="#fff" stroke={INK} strokeWidth="5" />
        <path d="M794 186Q812 206 816 252H794Z" fill="#fff" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
        <g className="wheels" fill="#ffc21a" {...line} strokeWidth={6}><circle cx="510" cy="374" r="19" /><circle cx="566" cy="374" r="19" /><circle cx="736" cy="374" r="19" /></g>
        {/* You, in the train */}
        <g><path d="M590 318V290Q590 268 612 268H616Q636 268 636 290V318Z" fill={BLUE} stroke={INK} strokeWidth="5" /><circle cx="613" cy="247" r="18" fill="#c68552" /><path d="M595 247C590 222 636 220 631 247C624 236 604 238 595 247Z" fill="#2b1a1a" /><path d="M630 288L660 276" stroke={INK} strokeWidth="17" strokeLinecap="round" /><path d="M630 288L660 276" stroke={BLUE} strokeWidth="8" strokeLinecap="round" /><circle cx="664" cy="274" r="8" fill="#c68552" /></g>
        <path className="ink-in up" pathLength={1} d="M656 238V194Q667 172 678 194V222" fill="none" stroke={BLUE} strokeWidth="7" strokeLinecap="round" /><path className="after down" d="M678 244L665 220H691Z" fill={BLUE} />
        <g className="ball"><Ball x={667} y={256} r={13} /></g>
        {/* Your own guess, by hand: the ball falls behind you */}
        <path className="ink-in mine" pathLength={1} d="M650 232C640 178 540 160 516 292" fill="none" stroke={RED} strokeWidth="8" strokeLinecap="round" />
        <g className="after pencil"><path d="M514 306L500 288L466 244L484 230L519 274Z" fill="#ffc21a" {...line} strokeWidth={6} /><path d="M514 306L500 288L519 274Z" fill="#fff" {...line} strokeWidth={5} /></g>
        <path className="wave" d="M410 426q10 -16 20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0t20 0" fill="none" stroke={BLUE} strokeWidth="6" strokeLinecap="round" />

        {/* The camera looks at your page: the train has a speed, but the ball has none */}
        <circle cx="404" cy="82" r="21" fill={INK} /><circle cx="404" cy="82" r="10" fill="#9bd0ff" /><circle cx="400" cy="78" r="3.5" fill="#fff" />
        <g transform="rotate(-5 316 434)">
          <rect x="244" y="342" width="156" height="186" rx="8" fill="#fff" {...line} />
          <path d="M262 366H288Q298 368 299 384V388H262Z" fill="#9bd0ff" stroke={INK} strokeWidth="4" strokeLinejoin="round" /><circle cx="270" cy="391" r="4.5" fill={INK} /><circle cx="291" cy="391" r="4.5" fill={INK} /><Ball x={280} y={434} r={13} />
          <g fontSize="25" fontWeight="600" fill={INK}><text x="310" y="388">20 m/s</text><text x="312" y="443">0 m/s</text></g>
          <path d="M268 482H346M268 504H316" stroke="#b9b6c9" strokeWidth="6" strokeLinecap="round" />
          <path className="ink-in ring" pathLength={1} d="M386 422C374 402 266 402 257 432C252 462 378 466 391 438C396 424 372 409 340 408" fill="none" stroke={RED} strokeWidth="6" strokeLinecap="round" />
        </g>
        <path d="M206 560C196 516 206 486 232 474" fill="none" stroke={INK} strokeWidth="50" strokeLinecap="round" /><path d="M206 560C196 516 206 486 232 474" fill="none" stroke={BLUE} strokeWidth="37" strokeLinecap="round" />
        <circle cx="244" cy="464" r="23" fill="#c68552" /><path d="M246 454H268" stroke="#c68552" strokeWidth="17" strokeLinecap="round" />

        {/* The chosen teacher, leaning out of the screen */}
        <svg x="800" y="186" width="340" height="374"><Portrait id={who} talking={at === 0 || at === 2} mouth={shape} at="left" box="-230 -176 460 506" /></svg>
        <path d="M846 520C822 480 806 440 796 400" fill="none" stroke={look.top} strokeWidth="50" strokeLinecap="round" /><path d="M846 520C822 480 806 440 796 400" fill="none" stroke={INK} strokeOpacity=".2" strokeWidth="50" strokeLinecap="round" /><path d="M846 520C822 480 806 440 796 400" fill="none" stroke={look.top} strokeWidth="41" strokeLinecap="round" />
        <path d="M794 394L780 356" stroke={look.skin} strokeWidth="28" strokeLinecap="round" /><circle cx="774" cy="342" r="22" fill={look.skin} /><path d="M768 332L722 300" stroke={look.skin} strokeWidth="14" strokeLinecap="round" />

        {/* What the teacher remembers about you: cricket, and the exam on Monday */}
        <g className="memory">
          <circle cx="1056" cy="226" r="8" fill="#fff" /><circle cx="1076" cy="200" r="13" fill="#fff" />
          <path d="M1010 176C972 176 964 128 1002 118C1004 84 1058 74 1078 96C1104 72 1160 80 1166 110C1206 112 1210 170 1168 176Z" fill="#fff" />
          <Ball x={1044} y={138} r={25} />
          <rect x="1094" y="110" width="68" height="56" rx="7" fill="#fff" {...line} strokeWidth={5} /><path d="M1097 124H1159" stroke="#c9372c" strokeWidth="14" /><text x="1128" y="156" data-fit="56" className="day" fill={INK} textAnchor="middle">{new Intl.DateTimeFormat(lang === 'hinglish' ? 'en' : langTag(lang), { weekday: 'short' }).format(new Date(2024, 0, 1))}</text>
        </g>
        <g className="teacher"><path d="M1088 246H1204Q1230 246 1230 272V300Q1230 326 1204 326H1096L1058 344L1064 312Q1062 306 1062 300V272Q1062 246 1088 246Z" fill="#fff" /><Bars x={1090} y={286} n={9} color={look.top} /></g>
        <g className="tongues-in" fontWeight="700" fontSize="36" textAnchor="middle" fill={INK}>
          <g><rect x="1092" y="346" width="62" height="58" rx="16" fill="#ffc9b8" /><text x="1123" y="388" lang="hi">अ</text></g>
          <g><rect x="1166" y="346" width="62" height="58" rx="16" fill="#9bd0ff" /><text x="1197" y="388" lang="ta">த</text></g>
        </g>

        <rect x="-2000" y="526" width="5240" height="1600" fill="#7a4726" /><path d="M-2000 526H3240" stroke={INK} strokeWidth="7" />
        <g className="tags" textAnchor="middle">{page.can.map((name, i) => <text key={i} x={PLACE[i][0]} y={PLACE[i][1]} data-fit={i === 1 || i === 4 ? 400 : 290} fill={i < 3 ? INK : '#fff'}>{name}</text>)}</g>
      </svg>
      <ul>{page.can.map((name) => <li key={name}>{name}</li>)}</ul>
    </div>
  );
}
