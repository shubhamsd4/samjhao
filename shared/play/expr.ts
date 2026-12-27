/** Small formulas, such as `v * cos(angle)`, read by hand so that nothing a model writes is ever run as code. */
export type Get = (id: string) => number;
export interface Formula { ids: string[]; run: (get: Get) => number }
const D = Math.PI / 180;
const FN: Record<string, (...a: number[]) => number> = {
  min: Math.min, max: Math.max, abs: Math.abs, sqrt: (x) => Math.sqrt(Math.max(0, x)), exp: Math.exp, log: (x) => Math.log(Math.max(1e-9, x)), floor: Math.floor, ceil: Math.ceil, round: Math.round, sign: Math.sign,
  // Angles are in degrees, because that is how they are taught.
  sin: (x) => Math.sin(x * D), cos: (x) => Math.cos(x * D), tan: (x) => Math.tan(x * D), atan2: (y, x) => Math.atan2(y, x) / D,
  clamp: (x, a, b) => Math.min(b, Math.max(a, x)), mix: (a, b, k) => a + (b - a) * Math.min(1, Math.max(0, k)), pow: (a, b) => Math.pow(a, b), mod: (a, b) => (b ? ((a % b) + b) % b : 0),
};
type Node = (g: Get) => number;
export function formula(src: string | number): Formula {
  if (typeof src === 'number') return { ids: [], run: () => src };
  if (src.length > 400) throw new Error('too long');
  const words = src.match(/\d+\.?\d*(?:e-?\d+)?|\.\d+|[A-Za-z_]\w*|<=|>=|==|!=|&&|\|\||[-+*/%^()<>,?:!]|\S/g) ?? [], ids = new Set<string>();
  let i = 0;
  const take = (w: string) => (words[i] === w ? (i++, true) : false), need = (w: string) => { if (!take(w)) throw new Error(`"${w}" was expected in ${src}`); };
  const left = (next: () => Node, ops: Record<string, (a: number, b: number) => number>) => (): Node => {
    let a = next();
    while (words[i] in ops && Object.hasOwn(ops, words[i])) { const f = ops[words[i++]], l = a, r = next(); a = (g) => f(l(g), r(g)); }
    return a;
  };
  const atom = (): Node => {
    const w = words[i++];
    if (w === undefined) throw new Error(`"${src}" ends too soon`);
    if (w === '(') { const x = pick(); need(')'); return x; }
    if (/^[\d.]/.test(w)) { const n = Number(w); if (Number.isNaN(n)) throw new Error(w); return () => n; }
    if (!/^[A-Za-z_]/.test(w)) throw new Error(`"${w}" can't be used in ${src}`);
    if (take('(')) {
      if (!Object.hasOwn(FN, w)) throw new Error(`there is no function ${w}`);
      const a: Node[] = [];
      if (!take(')')) { do a.push(pick()); while (take(',')); need(')'); }
      return (g) => FN[w](...a.map((x) => x(g)));
    }
    if (w === 'pi') return () => Math.PI;
    if (w === 'true' || w === 'false') return () => +(w === 'true');
    ids.add(w);
    return (g) => g(w);
  };
  const power = (): Node => { const a = atom(); if (!take('^')) return a; const b = unary(); return (g) => Math.pow(a(g), b(g)); };
  const unary = (): Node => { if (take('-')) { const a = unary(); return (g) => -a(g); } if (take('!')) { const a = unary(); return (g) => +!a(g); } take('+'); return power(); };
  const times = left(unary, { '*': (a, b) => a * b, '/': (a, b) => (b ? a / b : 0), '%': (a, b) => (b ? a % b : 0) });
  const plus = left(times, { '+': (a, b) => a + b, '-': (a, b) => a - b });
  const than = left(plus, { '<': (a, b) => +(a < b), '>': (a, b) => +(a > b), '<=': (a, b) => +(a <= b), '>=': (a, b) => +(a >= b), '==': (a, b) => +(Math.abs(a - b) < 1e-9), '!=': (a, b) => +(Math.abs(a - b) >= 1e-9) });
  const and = left(than, { '&&': (a, b) => +(!!a && !!b) }), or = left(and, { '||': (a, b) => +(!!a || !!b) });
  function pick(): Node { const a = or(); if (!take('?')) return a; const b = pick(); need(':'); const c = pick(); return (g) => (a(g) ? b(g) : c(g)); }
  const all = pick();
  if (i < words.length) throw new Error(`"${words[i]}" was not expected in ${src}`);
  return { ids: [...ids], run: (g) => { const x = all(g); return Number.isFinite(x) ? x : 0; } };
}

/** "Speed {round(v)} km/h": text with numbers in it. */
export function words(src: string): { ids: string[]; run: (get: Get) => string } {
  const bits = src.split(/\{([^}]*)\}/).map((x, k) => (k % 2 ? formula(x) : x));
  return { ids: bits.flatMap((b) => (typeof b === 'string' ? [] : b.ids)), run: (g) => bits.map((b) => (typeof b === 'string' ? b : tidy(b.run(g)))).join('') };
}
export const tidy = (n: number) => (Math.abs(n) >= 100 ? Math.round(n) : Math.abs(n) < 1 ? Math.round(n * 100) / 100 || 0 : Math.round(n * 10) / 10).toLocaleString('en-IN');
