/** Turns Devanagari into the Latin spelling people use on WhatsApp, and common Latin-letter Hindi back into Devanagari. */

const WORDS: Record<string, string> = {
  या: 'ya', नोट: 'note', नोटों: 'noton', जवान: 'jawan', वकील: 'vakeel', समुद्र: 'samudra',
  है: 'hai', हैं: 'hain', हूँ: 'hoon', हूं: 'hoon', हो: 'ho', था: 'tha', थी: 'thi', थे: 'the', में: 'mein', मैं: 'main', से: 'se', को: 'ko', का: 'ka', की: 'ki', के: 'ke', पर: 'par', और: 'aur', तो: 'toh', यह: 'yeh', ये: 'ye', वह: 'woh', वो: 'woh', यही: 'yahi', वही: 'wahi',
  नहीं: 'nahi', ना: 'na', न: 'na', क्या: 'kya', क्यों: 'kyun', क्यूँ: 'kyun', क्योंकि: 'kyunki', हाँ: 'haan', हां: 'haan', भी: 'bhi', ही: 'hi', जी: 'ji', इसलिए: 'isliye', लिए: 'liye', लिये: 'liye', कोई: 'koi', कई: 'kai', कुछ: 'kuch', बहुत: 'bahut', पहले: 'pehle', पहला: 'pehla', पहली: 'pehli', पहुँच: 'pahunch',
  कहते: 'kehte', कहता: 'kehta', कहती: 'kehti', रहता: 'rehta', रहती: 'rehti', रहते: 'rehte', रहना: 'rehna', कहना: 'kehna', कहा: 'kaha', रहा: 'raha', रही: 'rahi', रहे: 'rahe', यहाँ: 'yahan', यहां: 'yahan', वहाँ: 'wahan', वहां: 'wahan', कहाँ: 'kahan', कहां: 'kahan', जहाँ: 'jahan', जहां: 'jahan',
  गया: 'gaya', गई: 'gayi', गयी: 'gayi', गए: 'gaye', गये: 'gaye', आई: 'aayi', आए: 'aaye', आया: 'aaya', हुआ: 'hua', हुई: 'hui', हुए: 'hue', हमेशा: 'hamesha', हम: 'hum', तुम: 'tum', आप: 'aap', सब: 'sab', अब: 'ab', एक: 'ek', दो: 'do', तीन: 'teen', चार: 'chaar', पाँच: 'paanch', साल: 'saal',
  ज़्यादा: 'zyada', ज्यादा: 'zyada', थोड़ा: 'thoda', सिर्फ: 'sirf', सिर्फ़: 'sirf', मतलब: 'matlab', समझ: 'samajh', समझो: 'samjho', समझा: 'samjha', समझाओ: 'samjhao', रुपये: 'rupaye', रुपए: 'rupaye', ऊपर: 'upar', मुझे: 'mujhe', तुम्हें: 'tumhe', उन्हें: 'unhe', इन्हें: 'inhe', बिल्कुल: 'bilkul', बिलकुल: 'bilkul', सही: 'sahi', अपने: 'apne', अलग: 'alag', बड़ा: 'bada', चीज़: 'cheez', चीज़ें: 'cheezein', आँख: 'aankh', आँखें: 'aankhein', पानी: 'paani', मान: 'maan', लो: 'lo', दुगना: 'dugna', इसे: 'ise', उसे: 'use', शुरू: 'shuru', जगह: 'jagah', तरफ: 'taraf', तरफ़: 'taraf', वजह: 'wajah', तरह: 'tarah', ज़रूर: 'zaroor', दूर: 'door', नीचे: 'neeche', पीछे: 'peeche', सीधे: 'seedhe', सीधी: 'seedhi', सीधा: 'seedha', ठीक: 'theek', भाई: 'bhai', बताओ: 'batao', उधार: 'udhaar', दोनों: 'dono', तीनों: 'teeno', फिर: 'phir', चाहिए: 'chahiye', हमें: 'humein', हमने: 'humne', वरना: 'warna', कैसे: 'kaise', लाख: 'lakh', रास्ता: 'raasta', दूसरे: 'doosre', साइकिल: 'cycle', नए: 'naye', नई: 'nayi', यानी: 'yaani', गहरा: 'gehra', गहरी: 'gehri', वापस: 'wapas', वाला: 'wala', वाली: 'wali', वाले: 'wale', बाहर: 'bahar', जाता: 'jaata', बताता: 'batata', बताती: 'batati', बढ़ो: 'badho', चलो: 'chalo',
};
const C: Record<string, string> = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'f', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h', ळ: 'l', क़: 'q', ख़: 'kh', ग़: 'g', ज़: 'z', ड़: 'd', ढ़: 'dh', फ़: 'f' };
const V: Record<string, string> = { अ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऋ: 'ri', ऑ: 'o', ऍ: 'e' };
const M: Record<string, string> = { 'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ृ': 'ri', 'ॉ': 'o', 'ॅ': 'e' };
const NUKTA = '़', VIRAMA = '्';
const key = (w: string) => w.normalize('NFC').replace(/([क-ह])़/g, (x) => x);
const TABLE = new Map(Object.entries(WORDS).map(([k, v]) => [key(k), v]));

interface Bit { c: string; v: string; own: boolean } // consonant, vowel, whether the vowel was written

function word(w: string): string {
  const known = TABLE.get(key(w));
  if (known) return known;
  // "pahunchkar" is "pahunch" and "kar", so the ending is spelled on its own.
  if (w.length > 4 && /[क-हािीुूेैोौँं]कर$/.test(w)) return word(w.slice(0, -2)) + 'kar';
  const s = [...w.normalize('NFD')], bits: Bit[] = [];
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (V[ch]) bits.push({ c: '', v: V[ch], own: true });
    else if (C[ch]) { const n = s[i + 1] === NUKTA; bits.push({ c: C[n ? (ch + NUKTA).normalize('NFC') : ch] ?? C[ch + NUKTA] ?? NUKTAS[ch] ?? C[ch], v: 'a', own: false }); if (n) { bits.at(-1)!.c = NUKTAS[ch] ?? C[ch]; i++; } }
    else if (M[ch] && bits.length) { bits.at(-1)!.v = M[ch]; bits.at(-1)!.own = true; }
    else if (ch === VIRAMA && bits.length) { bits.at(-1)!.v = ''; bits.at(-1)!.own = true; }
    else if (ch === 'ं' || ch === 'ँ') { if (bits.length) bits.push({ c: 'n', v: '', own: true }); }
  }
  // The unwritten "a" is silent at the end of a word, and between two syllables that have a vowel.
  const last = bits.length - 1;
  if (last > 0 && !bits[last].own) bits[last].v = '';
  for (let i = last - 1; i > 0; i--) if (!bits[i].own && bits[i].c && bits[i + 1].v && bits[i + 1].c && bits[i - 1].v) bits[i].v = '';
  let out = bits.map((b, i) => {
    const end = i === last || (i === last - 1 && bits[last].c === 'n' && !bits[last].v);
    const v = end && b.v === 'aa' && bits.length > 1 ? 'a' : end && b.v === 'ee' ? 'i' : end && b.v === 'oo' ? 'u' : b.v === 'aa' && (i > 0 || (bits[1] && !bits[1].c)) ? 'a' : b.v;
    return b.c + v;
  }).join('');
  return out.replace(/^v(?=[aei])/, 'w').replace(/v(?=aa|a[lry])/g, 'w').replace(/chchh/g, 'chh').replace(/nb/g, 'mb').replace(/np/g, 'mp');
}
const NUKTAS: Record<string, string> = { क: 'q', ख: 'kh', ग: 'g', ज: 'z', ड: 'd', ढ: 'dh', फ: 'f' };
const DIGITS = '०१२३४५६७८९';

export function roman(text: string): string {
  const out = text.replace(/[०-९]/g, (d) => String(DIGITS.indexOf(d))).replace(/।/g, '.').replace(/[\u0900-\u0963\u0971-\u097F]+/g, word);
  // Sentences that began in Devanagari get a capital letter.
  return out.replace(/(^|[.?!]\s+)([a-z])/g, (all, a: string, b: string, at: number) => (/[\u0900-\u097F]/.test(text) && !/^n (one|two)\b/.test(out.slice(at + a.length)) ? a + b.toUpperCase() : all));
}

/** Words that can only be Hindi, whatever stands next to them. */
const BACK = new Map(Object.entries({
  hai: 'है', hain: 'हैं', hoon: 'हूँ', mein: 'में', aur: 'और', toh: 'तो', yeh: 'यह', ye: 'ये', woh: 'वो', wo: 'वो', nahi: 'नहीं', nahin: 'नहीं', kya: 'क्या', kyun: 'क्यों', kyon: 'क्यों', kyunki: 'क्योंकि', haan: 'हाँ', bhi: 'भी', ka: 'का', ki: 'की', ke: 'के', ko: 'को', se: 'से', par: 'पर', isliye: 'इसलिए', liye: 'लिए', lekin: 'लेकिन', agar: 'अगर', sirf: 'सिर्फ', jab: 'जब', tab: 'तब', phir: 'फिर', matlab: 'मतलब', bahut: 'बहुत', zyada: 'ज़्यादा', thoda: 'थोड़ा', thodi: 'थोड़ी', kam: 'कम', hota: 'होता', hoti: 'होती', hote: 'होते', jaata: 'जाता', jaati: 'जाती', jaate: 'जाते', jata: 'जाता', jati: 'जाती', karta: 'करता', karti: 'करती', karte: 'करते', raha: 'रहा', rahi: 'रही', rahe: 'रहे', gaya: 'गया', gayi: 'गई', aata: 'आता', aati: 'आती', aate: 'आते', dono: 'दोनों', hum: 'हम', tum: 'तुम', aap: 'आप', apna: 'अपना', apni: 'अपनी', apne: 'अपने', iska: 'इसका', iski: 'इसकी', iske: 'इसके', uska: 'उसका', uski: 'उसकी', uske: 'उसके', wala: 'वाला', wali: 'वाली', wale: 'वाले', andar: 'अंदर', bahar: 'बाहर', nikalti: 'निकलती', nikalta: 'निकलता', wajah: 'वजह', taraf: 'तरफ', chalo: 'चलो', dekho: 'देखो', socho: 'सोचो', bilkul: 'बिल्कुल', sahi: 'सही', seedhi: 'सीधी', seedha: 'सीधा', seedhe: 'सीधे', hoga: 'होगा', hogi: 'होगी', honge: 'होंगे', kaise: 'कैसे', jaise: 'जैसे', waise: 'वैसे', kitna: 'कितना', kitni: 'कितनी', paani: 'पानी', hamesha: 'हमेशा', abhi: 'अभी', yahan: 'यहाँ', wahan: 'वहाँ', kuch: 'कुछ', koi: 'कोई', sab: 'सब', ek: 'एक', hue: 'हुए', hua: 'हुआ', hui: 'हुई', karo: 'करो', karna: 'करना', sakta: 'सकता', sakti: 'सकती', sakte: 'सकते', chahiye: 'चाहिए', mudti: 'मुड़ती', kehte: 'कहते', yaani: 'यानी', yani: 'यानी', isse: 'इससे', usse: 'उससे',
}));
/** Words that are also English, changed only when a Hindi word stands beside them. */
const MAYBE = new Map(Object.entries({ to: 'तो', main: 'मैं', is: 'इस', us: 'उस', me: 'में', ho: 'हो', door: 'दूर', hi: 'ही', na: 'ना', tha: 'था', thi: 'थी', baad: 'बाद' }));
const HINDI = /[\u0900-\u097F]/;

export function native(text: string): string {
  const parts = text.split(/([\s,.?!।;:()"“”]+)/);
  const base = parts.map((p) => BACK.get(p.toLowerCase()) ?? p);
  if (!base.some((p) => HINDI.test(p))) return text;
  return base.map((p, i) => {
    const w = MAYBE.get(p.toLowerCase());
    if (!w) return p;
    const next = base[i + 2] ?? '', before = base[i - 2] ?? '', joined = /^to$/i.test(p) ? /^[,\s]+$/ : /^\s+$/;
    const nextHindi = joined.test(base[i + 1] ?? '') && HINDI.test(next), beforeHindi = joined.test(base[i - 1] ?? '') && HINDI.test(before);
    if (/^(is|us|main)$/i.test(p)) return nextHindi && !/^(है|हैं)$/.test(next) ? w : p;
    return nextHindi || beforeHindi ? w : p;
  }).join('');
}
