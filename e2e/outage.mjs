/** For tests only: while the file OUTAGE exists, this process has no internet. Open connections go silent, and new ones fail. */
import fs from 'node:fs';
import tls from 'node:tls';
const off = () => fs.existsSync(process.env.OUTAGE), real = globalThis.fetch, open = new Set();
const gone = () => Object.assign(new Error('getaddrinfo ENOTFOUND api.example'), { code: 'ENOTFOUND' });
globalThis.fetch = async (...a) => { if (off()) throw Object.assign(new TypeError('fetch failed'), { cause: gone() }); return real(...a); };
const connect = tls.connect;
tls.connect = (...a) => { const s = connect(...a); open.add(s); s.on('close', () => open.delete(s)); if (off()) setTimeout(() => s.destroy(gone()), 50); return s; };
setInterval(() => { for (const s of open) { if (off() && !s.isPaused()) { s.pause(); s.cork(); s.cut = true; } else if (!off() && s.cut) s.destroy(); } }, 100).unref();
