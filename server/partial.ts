/** Reads finished pieces out of JSON that is still being written. */
function closeOf(s: string, from: number): number {
  let depth = 0, inText = false;
  for (let i = from; i < s.length; i++) {
    const c = s[i];
    if (inText) { if (c === '\\') i++; else if (c === '"') { inText = false; if (!depth) return i + 1; } continue; }
    if (c === '"') inText = true;
    else if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') { depth--; if (!depth) return i + 1; }
  }
  return -1;
}
/** Where the value of a top-level key starts, or -1. */
function valueAt(s: string, key: string): number {
  let i = s.indexOf('{') + 1;
  if (!i) return -1;
  while (i < s.length) {
    const open = s.indexOf('"', i);
    if (open < 0) return -1;
    const end = closeOf(s, open);
    if (end < 0) return -1;
    const colon = s.indexOf(':', end);
    if (colon < 0) return -1;
    let v = colon + 1;
    while (/\s/.test(s[v] ?? '')) v++;
    if (s.slice(open, end) === JSON.stringify(key)) return v < s.length ? v : -1;
    if (/["{[]/.test(s[v] ?? '')) { i = closeOf(s, v); if (i < 0) return -1; } else { i = s.indexOf(',', v); if (i < 0) return -1; }
  }
  return -1;
}
/** The unfinished text of an object inside the one being written. */
export function inside(s: string, key: string): string { const at = valueAt(s, key); return at < 0 ? '' : s.slice(at); }
export function finished<T>(s: string, key: string): T | undefined {
  const at = valueAt(s, key);
  if (at < 0 || !/["{[]/.test(s[at])) return undefined;
  const end = closeOf(s, at);
  return end < 0 ? undefined : JSON.parse(s.slice(at, end));
}
export function finishedItems<T>(s: string, key: string): T[] {
  let at = valueAt(s, key);
  if (at < 0 || s[at] !== '[') return [];
  const out: T[] = [];
  for (at++; at < s.length;) {
    while (/[\s,]/.test(s[at] ?? '')) at++;
    if (s[at] === undefined || s[at] === ']') break;
    const end = closeOf(s, at);
    if (end < 0) break;
    out.push(JSON.parse(s.slice(at, end)));
    at = end;
  }
  return out;
}
