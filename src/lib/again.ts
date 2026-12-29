/** Part of the app that is loaded when it is needed. A short break in the internet must not leave its place empty for the rest of the visit, so it is tried again. */
export async function again<T>(load: () => Promise<T>, waits = [800, 2500, 6000]): Promise<T> {
  for (let i = 0; ; i++) {
    try { return await load(); } catch (e) {
      if (i >= waits.length) throw e;
      await new Promise((r) => setTimeout(r, waits[i]));
      if (await replaced()) { location.reload(); return new Promise<T>(() => {}); }
    }
  }
}
/** A newer version of the app has taken the place of the one that is open, and the parts of this one are gone. */
async function replaced(): Promise<boolean> {
  const mine = document.querySelector<HTMLScriptElement>('script[type=module][src*="/assets/index-"]')?.getAttribute('src');
  if (!mine) return false;
  const page = await fetch('/', { cache: 'no-store' }).then((r) => (r.ok ? r.text() : ''), () => '');
  return page.includes('/assets/index-') && !page.includes(mine);
}
