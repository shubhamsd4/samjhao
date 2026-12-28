import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from 'vitest';
import { BODIES, tidy } from '../shared/play/bodies.ts';
import { moment, sounds } from '../shared/play/beat.ts';

test.each(Object.values(BODIES).map((b) => [b.id, b] as const))('%s: the file has every part, and says who made it', (_id, b) => {
  const f = fs.readFileSync(path.join(import.meta.dirname, '../public', b.file)); expect(f.toString('latin1', 0, 4)).toBe('glTF');
  const names = JSON.parse(f.toString('utf8', 20, 20 + f.readUInt32LE(12))).nodes.map((n: any) => n.name);
  for (const p of b.parts) for (const n of p.nodes) expect(names).toContain(n);
  expect(new Set(b.parts.map((p) => p.id)).size).toBe(b.parts.length);
  for (const k of b.knobs) expect(k.value >= k.min && k.value <= k.max).toBe(true);
  expect(b.credit && b.source && b.licence).toBeTruthy();
});
test('an answer keeps to what the model has', () => {
  const b = BODIES.heart;
  expect(tidy(b, [{ say: ' देखो ', part: 'aorta', set: [{ id: 'beat', to: 900 }, { id: 'smoke', to: 1 }, { id: 'open', to: 'x' }] }, { say: '', part: 'lv', set: [] }])).toEqual([{ say: 'देखो', part: '', set: [{ id: 'beat', to: 190 }], hide: [], back: [] }]);
  expect(tidy(b, null)).toEqual([]);
});
test.each([40, 72, 120, 190])('at %i beats a minute the blood can only go one way', (bpm) => {
  let atria = 0, ventricles = 0, a = 0, v = 0;
  for (let i = 0; i < 1000; i++) { const m = moment(i / 1000, bpm); expect(m.inlet && m.outlet).toBe(false); if (m.atria > atria) { atria = m.atria; a = i; } if (m.ventricles > ventricles) { ventricles = m.ventricles; v = i; } }
  expect(atria).toBeGreaterThan(0.95); expect(ventricles).toBeGreaterThan(0.95); expect(a).toBeLessThan(v);
  const [lub, dub] = sounds(bpm); expect(0 < lub && lub < dub && dub < 1).toBe(true);
});
import { bodyFor, note, settle } from '../shared/play/bodies.ts';
import { guideFor, toMade, VISUAL_GUIDE } from '../server/lesson.ts';
test('a lesson about the heart gets the model, another one does not', () => {
  expect(bodyFor('Dil kaise dhadakta hai?')?.id).toBe('heart'); expect(bodyFor('दिल कैसे काम करता है')?.id).toBe('heart'); expect(bodyFor('Dilli ka itihaas, hearty food')).toBeNull();
  expect(guideFor('Newton')).toBe(VISUAL_GUIDE); expect(guideFor('human heart')).toContain('"model"');
});
test('each line knows how the model is set, and a part inside is never lit in a shut heart', () => {
  const b = BODIES.heart;
  expect(note(b, 'mitral open=100 speed=25')).toMatchObject({ part: 'mitral', set: [{ id: 'open', to: 100 }, { id: 'speed', to: 25 }] });
  expect(note(b, 'whole beat=150')).toMatchObject({ part: '', set: [{ id: 'beat', to: 150 }] });
  const s = settle(b, [note(b, 'whole'), note(b, 'mitral'), note(b, 'lv beat=150')]);
  expect(s.map((x) => [x.part, x.at.open, x.at.beat])).toEqual([['', 0, 72], ['mitral', 100, 72], ['lv', 100, 150]]);
});
test('a faster beat is not left in slow motion', () => {
  const b = BODIES.heart, slow = { part: '', at: { beat: 72, open: 100, speed: 20 }, hide: [] };
  expect(settle(b, [note(b, 'whole beat=160')], slow)[0].at).toEqual({ beat: 160, open: 100, speed: 100 });
  expect(settle(b, [note(b, 'whole beat=160 speed=20')], slow)[0].at.speed).toBe(100);
  expect(settle(b, [note(b, 'whole beat=160 speed=30')], slow)[0].at.speed).toBe(30);
});
test('the lesson writer can choose the model, and an unknown one becomes a drawing', () => {
  const raw = (search: string) => ({ title: 'T', visual: { type: 'model' as const, items: ['ra open=100', 'rv'], values: [], values2: [], names: [], unit: '', formula: '', brief: 'A heart', search, shows: '' }, lines: [{ say: 'a', focus: [] }, { say: 'b', focus: [] }] });
  const s = toMade(raw('heart')); expect(s.visual).toMatchObject({ type: 'model', body: 'heart' }); expect(s.lines.map((l) => l.focus)).toEqual([['1'], ['2']]);
  expect(toMade(raw('dragon')).visual).toMatchObject({ type: 'diagram', brief: 'A heart' });
});
import { TOOLS } from '../server/tools.ts';
import { readRow } from '../server/fast.ts';
test('every tool can be called by the name it has', () => {
  for (const t of TOOLS) expect(readRow(`DO: ${t.name} | x`)).toMatchObject({ tag: 'DO', wish: { name: t.name } });
});
test('a part can be taken away and brought back, and a lit part is always there', () => {
  const b = BODIES.heart, s = settle(b, [note(b, 'whole hide=rv,ra'), note(b, 'mitral'), note(b, 'rv'), note(b, 'la hide=la'), note(b, 'whole back=all')]);
  expect(s.map((x) => [x.part, x.hide.join(' ')])).toEqual([['', 'ra rv'], ['mitral', 'ra rv'], ['rv', 'ra'], ['', 'ra la'], ['', '']]);
  expect(note(b, 'whole hide=liver').hide).toEqual([]);
});
test('it turns to the angle asked for, and keeps it until another part is lit', () => {
  const b = BODIES.heart, s = settle(b, [note(b, 'whole turn=180 tilt=20'), note(b, 'whole beat=150'), note(b, 'lv')]);
  expect(s.map((x) => [x.at.turn, x.at.tilt])).toEqual([[180 - 360, 20], [180 - 360, 20], [undefined, undefined]]);
  expect(note(b, 'whole turn=270').set[0].to).toBe(-90); expect(note(b, 'whole tilt=200').set[0].to).toBe(80);
});

import { LANGUAGES } from '../shared/languages.ts';
import { nameOf, sheet } from '../shared/play/bodies.ts';
test.each(LANGUAGES)('$id: every part of every model has a name in its own script, and the teacher is told it', (l) => {
  const own = new RegExp(`^\\p{Script=${l.roman ? 'Latin' : l.script}}$`, 'u');
  for (const b of Object.values(BODIES)) {
    const all = b.parts.map((p) => nameOf(b, p.id, l.id)); expect(new Set(all).size).toBe(b.parts.length);
    for (const n of all) { expect(n?.trim()).toBeTruthy(); expect([...n].filter((c) => /\p{L}/u.test(c) && !own.test(c)), n).toEqual([]); expect(sheet(b, l.id)).toContain(n); }
    if (l.id !== 'en' && l.id !== 'hinglish') expect(b.names[l.id]).toHaveLength(b.parts.length);
  }
});
test.each(['dil kaise kaam karta hai', 'How the heart works', 'हृदय कैसे काम करता है', 'হৃদয় কীভাবে কাজ করে', 'হৃৎপিণ্ডের কাজ', 'இதயத்தின் வேலை', 'గుండె ఎలా పనిచేస్తుంది', 'हृदयाचं काम', 'હૃદય કેવી રીતે કામ કરે છે', 'ಹೃದಯದ ಕೆಲಸ', 'ഹൃദയത്തിന്റെ ജോലി', 'ਦਿਲ ਕਿਵੇਂ ਕੰਮ ਕਰਦਾ ਹੈ', 'ହୃଦୟ କିପରି କାମ କରେ'])('the heart is found in: %s', (x) => { expect(bodyFor(x)?.id).toBe('heart'); });
test('other words that look like it are left alone', () => { for (const x of ['दिल्ली का इतिहास', 'ਦਿੱਲੀ', 'हरा पौधा']) expect(bodyFor(x)).toBeNull(); });
test('a word brings up one model only', () => { const all = Object.values(BODIES).flatMap((b) => b.words.map((w) => w.normalize('NFC'))); expect(all.filter((w, i) => all.indexOf(w) !== i)).toEqual([]); });
test('every inside part, best view and cutaway is about something the model has', () => {
  for (const b of Object.values(BODIES)) { const ids = b.parts.map((p) => p.id), knobs = b.knobs.map((k) => k.id); for (const id of [...b.inside, ...Object.keys(b.best ?? {}), ...Object.keys(b.away ?? {}), ...Object.entries(b.clears ?? {}).flat(2)]) expect(ids).toContain(id); for (const v of Object.values(b.best ?? {})) for (const k of Object.keys(v)) expect(knobs).toContain(k); if (b.inside.length) expect(knobs.includes('open') || knobs.includes('apart')).toBe(true); }
});

test('the best angle of a part is only where the learner begins: an angle that is asked for wins', () => {
  const b = { ...BODIES.heart, knobs: [...BODIES.heart.knobs, { id: 'zoom', label: '', min: 50, max: 400, value: 100, unit: '%', means: '', free: true }], best: { lv: { open: 40, turn: 30, zoom: 200 } } }, s = settle(b, [note(b, 'lv'), note(b, 'lv turn=90 zoom=100'), note(b, 'lv open=100'), note(b, 'rv'), note(b, 'lv turn=-90')]);
  expect(s.map((x) => [x.at.open, x.at.turn, x.at.zoom])).toEqual([[40, 30, 200], [40, 90, 100], [40, 90, 100], [40, undefined, undefined], [40, -90, 200]]);
});

test('every movement is in the file, and what it uses are parts of the model', () => {
  for (const b of Object.values(BODIES)) { const f = fs.readFileSync(path.join(import.meta.dirname, '../public', b.file)), names = (JSON.parse(f.toString('utf8', 20, 20 + f.readUInt32LE(12))).animations ?? []).map((a: any) => a.name), ids = b.parts.map((p) => p.id); expect(b.knobs.some((k) => k.id === 'move')).toBe(!!b.clips); for (const c of b.clips ?? []) { expect(names).toContain(c.file); expect(c.id).toMatch(/^[a-z]+$/); for (const p of [...(c.uses ?? []), ...(c.helps ?? [])]) expect(ids).toContain(p); } }
});
test('the teacher chooses a movement by its name or number, and it starts afresh', () => {
  const b = BODIES.muscles; expect(note(b, 'whole move=pushup').set).toEqual([{ id: 'move', to: 2 }]); expect(note(b, 'whole move=1.4').set).toEqual([{ id: 'move', to: 1 }]); expect(note(b, 'whole move=99').set[0].to).toBe(b.clips!.length); expect(note(b, 'whole move=dance').set).toEqual([]);
  const s = settle(b, [note(b, 'whole move=squat turn=90'), note(b, 'whole moment=50 speed=0'), note(b, 'whole move=pushup'), note(b, 'quads')]);
  expect(s.map((x) => [x.at.move, x.at.turn, x.at.moment, x.at.speed])).toEqual([[1, 90, undefined, 100], [1, 90, 50, 0], [2, undefined, undefined, 100], [2, undefined, undefined, 100]]);
  expect(sheet(b)).toContain('1: a squat, which uses quads, glutes'); expect(bodyFor('Squat dikhao')?.id).toBe('muscles'); expect(bodyFor('தசைகள் எப்படி வேலை செய்கின்றன')?.id).toBe('muscles');
});
test('a muscle is never lit in a model that has only its skeleton left', () => {
  const b = BODIES.muscles; expect(settle(b, [note(b, 'bones move=squat'), note(b, 'biceps')]).map((x) => x.at.open)).toEqual([100, 0]);
});
test.each(['Car ka engine kaise kaam karta hai?', 'How a petrol engine works', 'इंजन कैसे काम करता है', 'গাড়ির ইঞ্জিন', 'கார் இன்ஜின் எப்படி வேலை செய்கிறது', 'కారు ఇంజిన్ ఎలా పనిచేస్తుంది', 'गाडीचं इंजिन कसं चालतं', 'કારનું એન્જિન', 'ಕಾರಿನ ಎಂಜಿನ್ ಹೇಗೆ ಕೆಲಸ ಮಾಡುತ್ತದೆ', 'കാറിന്റെ എഞ്ചിൻ', 'ਕਾਰ ਦਾ ਇੰਜਣ', 'କାର ଇଞ୍ଜିନ କିପରି କାମ କରେ'])('the engine is found in: %s', (x) => { expect(bodyFor(x)?.id).toBe('engine'); });
test('other engines are left alone', () => { for (const x of ['Search engine', 'Bhaap ka engine aur railway', 'The steam engine']) expect(bodyFor(x)).toBeNull(); });
test.each(['Computer ke andar kya hota hai?', 'Parts of a computer', 'कंप्यूटर के अंदर क्या है', 'কম্পিউটারের ভিতরে কী আছে', 'கணினியின் பாகங்கள்', 'కంప్యూటర్ భాగాలు', 'संगणकाचे भाग', 'કમ્પ્યુટરના ભાગો', 'ಕಂಪ್ಯೂಟರ್ ಭಾಗಗಳು', 'കമ്പ്യൂട്ടറിന്റെ ഭാഗങ്ങൾ', 'ਕੰਪਿਊਟਰ ਦੇ ਹਿੱਸੇ', 'କମ୍ପ୍ୟୁଟରର ଅଂଶ'])('the computer is found in: %s', (x) => { expect(bodyFor(x)?.id).toBe('computer'); });
test.each(['Saurmandal ke grah', 'The solar system', 'How do planets move round the Sun?', 'सौरमंडल', 'সৌরজগৎ', 'சூரிய குடும்பம்', 'సౌర కుటుంబం', 'सूर्यमाला', 'સૂર્યમંડળ', 'ಸೌರವ್ಯೂಹ', 'സൗരയൂഥം', 'ਸੂਰਜੀ ਪਰਿਵਾਰ', 'ସୌରଜଗତ'])('the solar system is found in: %s', (x) => { expect(bodyFor(x)?.id).toBe('solarsystem'); });
test('other suns and planets are left alone', () => { for (const x of ['How a solar panel system works', 'Save our planet from plastic', 'Mercury in a thermometer', 'सूर्यग्रहण', 'সূর্যগ্রহণ', 'சூரிய கிரகணம்', 'Mars chocolate']) expect(bodyFor(x)).toBeNull(); });
test.each(['Prithvi ke andar kya hai?', 'Layers of the Earth', 'पृथ्वी की परतें', 'पृथ्वी के अंदर क्या है', 'পৃথিবীর স্তর', 'பூமியின் அடுக்குகள்', 'భూమి పొరలు', 'पृथ्वीचे अंतरंग', 'પૃથ્વીના સ્તરો', 'ಭೂಮಿಯ ಪದರಗಳು', 'ഭൂമിയുടെ പാളികൾ', 'ਧਰਤੀ ਦੀਆਂ ਪਰਤਾਂ', 'ପୃଥିବୀର ସ୍ତର'])('the Earth is found in: %s', (x) => { expect(bodyFor(x)?.id).toBe('earth'); });
test.each(['Din aur raat kaise hote hain?', 'Why do we have seasons on Earth?', 'दिन और रात कैसे होते हैं', 'দিন ও রাত', 'இரவும் பகலும்', 'పగలు రాత్రి ఎలా', 'दिवस आणि रात्र', 'દિવસ અને રાત', 'ಹಗಲು ರಾತ್ರಿ', 'രാത്രിയും പകലും', 'ਦਿਨ ਅਤੇ ਰਾਤ', 'ଦିନ ଓ ରାତି', 'Mausam kyun badalta hai'])('the seasons are found in: %s', (x) => { expect(bodyFor(x)?.id).toBe('seasons'); });
test('the ground, a night match and the four seasons of a shop are left alone', () => { for (const x of ['Earthworms in the soil', 'India wins the day night cricket match', 'Save the Earth', 'Football season', 'Earthing in a plug']) expect(bodyFor(x)).toBeNull(); });

test.each([
  ['animalcell', ['What is a cell?', 'कोशिका क्या है', 'Koshika ke andar kya hota hai', 'কোষ কী', 'செல் என்றால் என்ன', 'కణం అంటే ఏమిటి', 'पेशी म्हणजे काय', 'કોષ શું છે', 'ಜೀವಕೋಶ ಎಂದರೇನು', 'കോശം എന്താണ്', 'ਸੈੱਲ ਕੀ ਹੈ', 'କୋଷ କଣ']],
  ['plantcell', ['Plant cell ke parts', 'पादप कोशिका की संरचना', 'पौधे की कोशिका', 'Paudhe ki koshika', 'উদ্ভিদ কোষের গঠন', 'தாவர செல்லின் அமைப்பு', 'మొక్క కణం', 'वनस्पती पेशीची रचना', 'વનસ્પતિ કોષની રચના', 'ಸಸ್ಯ ಜೀವಕೋಶ', 'സസ്യകോശം', 'ਪੌਦਾ ਸੈੱਲ', 'ଉଦ୍ଭିଦ କୋଷ', 'How chloroplasts catch solar energy']],
  ['bacterium', ['What is a bacterial cell?', 'Cell wall of bacteria', 'बैक्टीरिया क्या है', 'ব্যাকটেরিয়ার গঠন', 'பாக்டீரியாவின் அமைப்பு', 'బ్యాక్టీరియా', 'जिवाणू म्हणजे काय', 'બેક્ટેરિયા', 'ಬ್ಯಾಕ್ಟೀರಿಯಾ', 'ബാക്ടീരിയ', 'ਬੈਕਟੀਰੀਆ', 'ବ୍ୟାକ୍ଟେରିଆ']],
])('%s: the right cell in every language', (id, texts) => { for (const x of texts) expect(bodyFor(x)?.id, x).toBe(id); });
test('a cell that is not alive brings no model', () => { for (const x of ['Dry cell kaise kaam karta hai', 'Solar cell', 'Battery ke cell', 'Cell phone', 'विद्युत सेल', 'மின் செல்', 'Excellent work']) expect(bodyFor(x), x).toBeNull(); });
test.each([
  ['Titli ke pankh', 'butterfly'], ['तितलियाँ कैसे उड़ती हैं', 'butterfly'], ['பட்டாம்பூச்சியின் இறக்கை', 'butterfly'], ['Life cycle of a butterfly', 'butterflylife'], ['तितली का जीवन चक्र', 'butterflylife'], ['প্রজাপতির জীবনচক্র', 'butterflylife'], ['సీతాకోకచిలుక జీవిత చక్రం', 'butterflylife'], ['फुलपाखराचं जीवनचक्र', 'butterflylife'], ['ಚಿಟ್ಟೆಯ ಜೀವನ ಚಕ್ರ', 'butterflylife'], ['ചിത്രശലഭത്തിന്റെ ജീവിതചക്രം', 'butterflylife'], ['caterpillar kya khaati hai', 'butterflylife'],
  ['How a frog hops', 'frog'], ['मेंढक', 'frog'], ['ব্যাঙের পা', 'frog'], ['ବେଙ୍ଗର ଗୋଡ଼', 'frog'], ['Frog life cycle', 'froglife'], ['metamorphosis in a frog', 'froglife'], ['मेंढक का जीवन चक्र', 'froglife'], ['தவளையின் வாழ்க்கை சுழற்சி', 'froglife'], ['દેડકાનું જીવનચક્ર', 'froglife'], ['tadpole', 'froglife'],
  ['Madhumakkhi shahad kaise banati hai', 'honeybee'], ['मधुमक्खियाँ', 'honeybee'], ['தேனீக்கள்', 'honeybee'], ['ਮਧੂ ਮੱਖੀਆਂ', 'honeybee'],
])('%s brings up %s', (x, id) => { expect(bodyFor(x)?.id).toBe(id); });
test('the water cycle, a bank and Bengaluru bring up no animal', () => { for (const x of ['The water cycle', 'जीवन क्या है', 'ব্যাঙ্ক কীভাবে কাজ করে', 'ବେଙ୍ଗାଲୁରୁ']) expect(bodyFor(x)).toBeNull(); });
import { KIND, type Body, type Kind } from '../shared/play/card.ts';
test('of several things in one file only one is shown: another one starts afresh, and a part brings the thing that has it', () => {
  const kinds: Kind[] = [{ id: 'one', en: 'one', nodes: ['a'], parts: ['lv', 'rv'] }, { id: 'two', en: 'two', nodes: ['b'], parts: ['lv', 'ra'] }], b: Body = { ...BODIES.heart, inside: [], best: undefined, kinds, knobs: [...BODIES.heart.knobs, KIND(kinds)] };
  const s = settle(b, [note(b, 'lv hide=rv open=40'), note(b, 'ra'), note(b, 'lv'), note(b, 'rv kind=two'), note(b, 'whole kind=one')]);
  expect(s.map((x) => [x.part, x.at.kind, x.at.open, x.hide.join()])).toEqual([['lv', 1, 40, 'rv'], ['ra', 2, 0, ''], ['lv', 2, 0, ''], ['', 2, 0, ''], ['', 1, 0, '']]);
  for (const m of Object.values(BODIES)) { expect(m.knobs.some((k) => k.id === 'kind')).toBe(!!m.kinds); for (const k of m.kinds ?? []) { expect(k.id).toMatch(/^[a-z]+$/); for (const p of k.parts) expect(m.parts.map((x) => x.id)).toContain(p); } if (m.kinds) for (const p of m.parts) expect(m.kinds.some((k) => k.parts.includes(p.id)), p.id).toBe(true); }
});
