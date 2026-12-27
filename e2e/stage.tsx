/** The real lesson screen with a made-up tutor, so that any moment can be shown at once. Only for e2e/face.ts. */
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/schibsted-grotesk';
import '../src/style.css';
import { Live } from '../src/ui/Live.tsx';
import { Mouth } from '../src/lib/mouth.ts';
import { SHUT } from '../src/lib/lips.ts';
import type { Session } from '../src/ui/App.tsx';
import type { State } from '../src/lib/tutor.ts';

const eyes = { state: 'off', stream: null, sees: null, closer: '', subscribe: () => () => {}, snapshot: () => 'off', toggle() {} }, all = new Set<() => void>(), audio = new Audio(), lips = new Mouth();
let state = {} as State;
const tutor = new Proxy({ eyes, subscribe: (f: () => void) => { all.add(f); return () => all.delete(f); }, snapshot: () => state, get state() { return state; } } as Record<string, unknown>, { get: (t, k) => (k in t ? t[k as string] : () => {}) });
let root: ReturnType<typeof createRoot> | null = null, n = 0;
Object.assign(window, {
  /** Shows a moment. `fresh` starts again with another teacher. */
  show(s: State, fresh: boolean) {
    state = s;
    if (!root || fresh) { root?.unmount(); root = createRoot(document.getElementById('root')!); root.render(<Live session={{ n: ++n, who: s.lesson?.teacher ?? 'meera', tutor, files: { lesson: '' }, loud: { set() {} }, names: [], text: '', voice: false, mouth: () => (audio.paused ? SHUT : lips.shape()) } as unknown as Session} home={() => {}} menu={() => {}} self={() => {}} />); } else all.forEach((f) => f());
  },
  audio, async say(url: string) { audio.src = url; await audio.play(); lips.follow(audio); },
});
