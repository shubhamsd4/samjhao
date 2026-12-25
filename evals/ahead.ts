/** Answers begun from the live words, which are in another script than the final transcript: the same facts, and a quote only when the page says it. Then: a clip can be read while it is made, in several scripts. */
import { ahead, reply, type Moment } from '../server/tutor.ts';
import { speech } from '../server/sarvam.ts';
import { sameWords } from '../shared/same.ts';
import { fixture, suite } from './lib.ts';
const l = fixture('light'), m: Moment = { step: 0, stage: 'teach', line: l.steps[0].slide.lines[1].caption, history: [] }, page = JSON.stringify(l.sources).replace(/\s+/g, ' ').toLowerCase();
const ASK: [string, string, RegExp, boolean][] = [
  ['ग्लास में लाइट की स्पीड कितनी होती है', 'Glass mein light ki speed kitni hoti hai?', /2,?00,?000|do lakh/i, true], ['पानी का रिफ्रैक्टिव इंडेक्स कितना है', 'Paani ka refractive index kitna hai?', /1\.33/, true],
  ['डायमंड में लाइट कितनी स्लो हो जाती है', 'Diamond mein light kitni slow ho jaati hai?', /2\.42|1,?2\d,?000/, true], ['लाइट सबसे तेज कहां चलती है', 'Light sabse tez kahan chalti hai?', /empty|vacuum|khaali/i, true],
  ['फोटोसिंथेसिस क्या होता है', 'Photosynthesis kya hota hai?', /plant|paudh/i, false], ['रेनबो कैसे बनता है', 'Rainbow kaise banta hai?', /drop|boond|colou?r|prism/i, false], ['न्यूटन कौन था', 'Newton kaun tha?', /scientist|vaigyanik/i, false],
];
await suite('begun from the live words', 0.85, ASK.map(([live, final, want, onPage]) => ({ name: final, run: async () => {
  if (!sameWords(live, final)) return 'not taken for the same sentence';
  const r = await reply(l, m, final, () => {}, undefined, ahead(l, m, live));
  if (r.do !== 'answer') return JSON.stringify(r);
  const said = r.lines.map((x) => x.caption).join(' ');
  if (!want.test(said)) return 'wrong: ' + said;
  if (r.cite && !page.includes((r.cite.quote ?? "").replace(/\s+/g, ' ').toLowerCase())) return 'quote is not on the page: ' + r.cite.quote;
  return !onPage && r.cite ? 'quotes the page for something it does not say' : null;
} })), 3);
await suite('voice in other scripts', 1, ([['ta', 'ஒளி ஏன் வளைகிறது என்று பார்ப்போம்.'], ['bn', 'আলো কেন বেঁকে যায় দেখি।'], ['en', 'Let us see why light bends today.']] as const).map(([lang, t]) => ({ name: lang, run: async () => { const b = await speech(t, lang, 'rao'); return b.length > 8000 ? null : `${b.length} bytes`; } })), 3);
