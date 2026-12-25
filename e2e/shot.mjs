import puppeteer from 'puppeteer-core';
const [, , url, out, w = '1440', h = '1000'] = process.argv;
const b = await puppeteer.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, defaultViewport: { width: +w, height: +h } });
const p = await b.newPage();
await p.goto(url);
await new Promise((r) => setTimeout(r, 800));
await p.screenshot({ path: out, fullPage: true });
await b.close();
