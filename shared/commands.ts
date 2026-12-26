import type { Command } from './types.ts';

const norm = (s: string) => ` ${s.toLowerCase().normalize('NFC').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()} `;

const RULES: [Command, RegExp][] = [
  ['menu', / (side ?bar|menu|(meri|mere|mera|saari|saare|sare|sab|baaki) lessons?) (kholo|khol do|kholiye|dikhao|dikha do|dikhaiye|open karo)| (open|show)( me)?( the| my| all)* (side ?bar|menu|lessons) |साइड ?बार (खोल|दिखा)|मेन्यू (खोल|दिखा)|मेरे (लेसन|lessons?) (खोल|दिखा)/],
  ['page', / (asli|original|real|full|poora|pura) (page|panna) | page (dikhao|dikha do|dikhana|dikhaiye|kholo) |show( me)? the (real |full |original |whole )?page|असली पेज|पेज दिखा/],
  ['clip', / clip (chalao|chala do|dikhao|play karo) | video (chalao|chala do|dikhao) |play (the )?(clip|video)|क्लिप चला|वीडियो चला/],
  ['slower', / (thoda )?(dheere|dhire|slow|slowly) (bolo|boliye|karo|please)|(speak |go )?slower|slow down|धीरे बोल/],
  ['faster', / (thoda )?(tez|jaldi|fast) (bolo|boliye|karo)|(speak |go )?faster|speed up|तेज़ बोल|तेज बोल/],
  ['repeat', / (phir|fir|dobara|wapas) (se )?(bolo|batao|boliye|suna|sunao)|^ ?(repeat|say (that|it) again|once more|again)( please)? ?$|(repeat|say) (that|it|this)( again)?|फिर से (बोल|बता|सुना)|दोबारा/],
  ['next', / (agla|agli) (slide|wala|wali|chalo)| aage (slide|wala|badho|badhte|badhe|badhen|badhein|badhiye|badhiyega|badhaye|badhaiye|badhao|badh jao|badh jaiye|chalo|chalte|chale|chalen|chalein|chaliye|chaliyega)| next( slide| one)? | skip( it| this| karo)? |move on|आगे (बढ़|चल)(ो|िए|िये|िएगा|ते|ें|े|ाओ|ाइए|ाइये|ाएं|ाएँ|ाये|ाए|) |अगला/],
  ['back', / (wapas|vapas|vapis) (chalo|chalte|jao|chaliye)|peeche (chalo|jao)|go back|back to (the )?(lesson|slide)|वापस (चल|जा)|पीछे/],
  ['stop', /^ ?(ek (minute|second|sec) )?(ruko|rukiye|rukna|ruk|roko|stop|wait|pause|hold on|bas|ek minute|ek second|one (second|minute)|रुको|रुकिए|रुक|रोको|एक मिनट|एक सेकंड|बस)( (na|please|zara|yaar|ruko|जरा|ज़रा|ना))? ?$/],
  ['stop', /^ ?(দাঁড়াও|দাঁড়ান|থামো|থামুন|இருங்க|இரு|நிறுத்துங்க|நில்லுங்க|நிறுத்து|ఆగు|ఆగండి|थांब|थांबा|ઊભા રહો|ઉભા રહો|રોકો|થોભો|ತಡಿ|ತಡಿರಿ|ನಿಲ್ಲಿ|ನಿಲ್ಲಿಸಿ|നിൽക്ക്|നിൽക്കൂ|നിർത്തൂ|ਰੁਕੋ|ਰੁਕ|ରୁହ|ରୁହନ୍ତୁ|ରୁକ) ?$/],
  ['go', /^ ?(haan|han|ha|haa|yes|yeah|yep|ok|okay|theek hai|thik hai|sahi hai|clear|clear hai|samajh (gaya|gayi|aa gaya|aaya)|chalo|got it|continue|go on|carry on|start|shuru( karo| karte hain| kare)?|ready|sure|bilkul|हाँ|हां|ठीक है|चलो|शुरू( करो)?|समझ (गया|गयी|गई|आ गया))( (haan|yes|ok|okay|clear|clear hai|chalo|theek hai|continue|please|samajh gaya|samajh gayi|aa gaya|ji|जी|है))* ?$/],
];

/** The words the hints on the screen tell a learner to say, in each language. Only the whole phrase counts. */
const SAID: [Command, string][] = [
  ['stop', 'থামুন, দাঁড়াও, ತಾಳಿ, ನಿಲ್ಲಿ, நிறுத்துங்க, ఆగండి, थांबा, ઊભા રહો, നിൽക്കൂ, ਰੁਕੋ, ରୁହନ୍ତୁ'],
  ['go', 'पुढे चला, पुढे चल, चालू ठेवा, ठीक आहे, চালিয়ে যাও, চালিয়ে যান, ঠিক আছে, தொடருங்க, தொடரு, தொடரவும், சரி, కొనసాగించండి, కొనసాగించు, సరే, ಮುಂದುವರಿಸಿ, ಮುಂದುವರೆಸಿ, ಸರಿ, തുടരൂ, തുടരുക, ശരി, ચાલુ રાખો, આગળ વધો, ઠીક છે, ਅੱਗੇ ਚੱਲੋ, ਅੱਗੇ ਵਧੋ, ਠੀਕ ਹੈ, ଆଗକୁ ଚାଲନ୍ତୁ, ଆଗକୁ ଚାଲ, ଠିକ୍ ଅଛି, ଠିକ ଅଛି'],
  ['back', 'मागे जा, मागे चला, পিছনে যাও, পেছনে যাও, பின்னாடி போங்க, பின்னாடி போ, వెనక్కి వెళ్ళండి, వెనక్కి వెళ్లండి, ಹಿಂದೆ ಹೋಗಿ, പിന്നോട്ട് പോകൂ, പിന്നോട്ട് പോകുക, પાછા જાઓ, ਪਿੱਛੇ ਜਾਓ, ପଛକୁ ଯାଆନ୍ତୁ, ପଛକୁ ଯାଅ'],
  ['next', 'छोड़ दो, सोडून द्या, বাদ দাও, விட்டுடுங்க, விட்டுவிடுங்க, వదిలేయండి, ಬಿಟ್ಟುಬಿಡಿ, ಬಿಟ್ಟು ಬಿಡಿ, ഒഴിവാക്കൂ, છોડી દો, ਛੱਡੋ, ਛੱਡ ਦਿਓ, ଛାଡ଼ି ଦିଅନ୍ତୁ'],
];
const WHOLE = new Map(SAID.flatMap(([c, all]) => all.split(', ').map((x) => [norm(x), c] as const)));

const JOIN = / (aur|and|but|lekin|magar|also|then|और|लेकिन|मगर) /, UNDO = / (actually|nahi nahi|nahin nahin|no no|no wait|wait no|(nahi|nahin|no|achha|accha) (ruko|ruk|yaar|chhodo|chodo|rehne|mat)|rehne do|mat karo|नहीं नहीं|नहीं रुको|रहने दो|मत करो) /;
/** More was said than one short thing: something was added to it, or taken back. An option of the quiz may itself say "slow and bends", so there it takes more words that are in no option. */
export function added(heard: string, options: string[] = []): 'more' | 'undone' | null {
  const own = new Set(norm(options.join(' ')).trim().split(' ')), fresh = (ws: string[]) => ws.filter((w) => !own.has(w));
  const words = norm(heard).trim().split(' '), s = ` ${options.length ? words.filter((w) => !own.has(w) || /^[abc]$/.test(w)).join(' ') : words.join(' ')} `;
  if (/ \S.* (?=\S)/.test(s) && UNDO.test(s.replace(/^ \S+/, ''))) return 'undone';
  const at = words.findIndex((w, i) => i > 0 && i < words.length - 1 && JOIN.test(` ${w} `));
  if (at < 0) return null;
  const need = !options.length ? 1 : words.slice(0, at).some((w) => /^[abc]$/.test(w)) ? 2 : 4;
  return (options.length ? fresh(words.slice(at + 1)) : words.slice(at + 1)).length >= need ? 'more' : null;
}

/** Short spoken commands are understood in the browser, so the tutor reacts at once. */
export function command(heard: string): Command | null {
  const s = norm(heard);
  const phrase = WHOLE.get(s);
  if (phrase) return phrase;
  const words = s.trim().split(' ').length;
  if (words > 9) return null;
  // "Aage kya hota hai?" is a question, not a command.
  if (/ (kya|kyun|kyu|kyon|kaise|kitna|kitni|kitne|kaun|kaunsa|matlab|what|why|how|when|which|who|क्या|क्यों|कैसे|कितना|कितनी|कौन|मतलब) /.test(s)) return null;
  // Someone who did not understand needs it explained another way, not the same words again. The teacher deals with that.
  if (/ (samajh|samjh|samjha|samjhi) (me |mein )?(nahi|nahin|ni)|(nahi|nahin) (samajh|samjh)|(didn ?t|did not|don ?t|do not|not) (understand|get|clear)|समझ (में )?नहीं|नहीं समझ/.test(s)) return null;
  for (const [c, r] of RULES) if (r.test(s)) return added(heard) ? null : c;
  return null;
}

/** "Aage badhiye" can mean "go on from where we were" or "go to the next thing". "Next", "skip" and "agla" can only mean the next thing. */
export const isGoOn = (heard: string) => / (aage|आगे) | move on /.test(norm(heard)) && !/ (next|skip|agl[aie]|chhod\S*|chod\S*|(अगल|छोड़)\S*) /.test(norm(heard));

/** "Haan", "achha", "hmm": the learner is following along. The tutor keeps talking, as a person would. */
export const isNod = (heard: string) => /^ ((haan|han|haa|ha|ji|hmm+|hm|uh huh|mm+|achha|accha|acha|ok|okay|theek hai|thik hai|sahi|sahi hai|right|yes|yeah|yep|हाँ|हां|हा|जी|हम्म*|अच्छा|ठीक है|सही|सही है|ओके|ஆமா|ஆமாம்|சரி|అవును|సరే|হ্যাঁ|আচ্ছা|ঠিক আছে|हो|बरं|હા|બરાબર|ಹೌದು|ಸರಿ|അതെ|ശരി|ਹਾਂ|ਠੀਕ ਹੈ|ହଁ|ଠିକ ଅଛି) )+$/.test(norm(heard).replace(/ (?=\S)/g, ' ').replace(/ {2,}/g, ' '));
/** "Mujhe yeh samajh nahi aaya ki...": more is coming, so the tutor waits for it. */
export const isUnfinished = (heard: string) => !/\?\s*$/.test(heard) && / (ki|aur|ya|kyunki|kyonki|lekin|magar|matlab|agar|jab|jaise|toh agar|and|or|but|because|if|when|that|the|a|like|so|कि|और|या|क्योंकि|लेकिन|मगर|मतलब|अगर|जब|जैसे) $/.test(norm(heard)) && norm(heard).trim().includes(' ');
export const isUnderstood = (heard: string) => norm(heard).trim().split(' ').length <= 6 && / (samajh (gaya|gayi|aa gaya|aaya)|samaj (gaya|gayi)|clear( hai)?|got it|understood|makes sense|समझ (गया|गयी|गई|आ गया|आया)|क्लियर) /.test(norm(heard)) && !/ (nahi|nahin|not|nhi|नहीं|kya|क्या|lekin|but|par|लेकिन|पर) /.test(norm(heard));

/** "Pata nahi", "rehne do": they would rather be shown than guess. */
export const isUnsure = (heard: string) => norm(heard).trim().split(' ').length <= 6 && / (pata nahi|pata nahin|nahi pata|nahin pata|nahi maloom|no idea|not sure|(don t|dont|do not) know|idk|skip|chhodo|chodo|rehne do|(just )?show me|(tum|aap|seedha) (hi )?(batao|dikhao|bata do|dikha do)|पता नहीं|नहीं पता|मालूम नहीं|छोड़ो|रहने दो) |^ (aage (badho|chalo)|chalo|continue|go on|move on|next|आगे (बढ़ो|चलो)|चलो) $/.test(norm(heard));

/** "ruko, kitni slow?" becomes "kitni slow?", so the question isn't mixed with the interruption. */
export const withoutStop = (s: string) => s.replace(/^\s*((ruko|rukiye|ruk|wait|stop|hold on|ek (minute|second|sec)|one (minute|second)|रुको|रुकिए|एक मिनट|एक सेकंड)(?![\p{L}\p{M}])[\s,.!।]*)+/iu, '').trim() || s.trim();

const LETTERS: [RegExp, number][] = [
  [/^ (option |answer |jawab |ans |विकल्प )?(a|ay|ae|ए|pehla|pehli|pahla|first|one|1|पहला|पहली)( (hai|wala|wali|option|one|hoga|है|वाला|वाली|ऑप्शन))* $/, 0],
  [/^ (option |answer |jawab |ans |विकल्प )?(b|be|bee|बी|doosra|dusra|doosri|dusri|second|two|2|दूसरा|दूसरी)( (hai|wala|wali|option|one|hoga|है|वाला|वाली|ऑप्शन))* $/, 1],
  [/^ (option |answer |jawab |ans |विकल्प )?(c|see|sea|si|सी|teesra|tisra|teesri|tisri|third|three|3|तीसरा|तीसरी)( (hai|wala|wali|option|one|hoga|है|वाला|वाली|ऑप्शन))* $/, 2],
];

/** The quiz option the learner named, by letter, by order or by saying the option itself. */
export function spokenOption(heard: string, options: string[]): number | null {
  const s = norm(heard.replace(/\b(mujhe lagta hai|i think|shayad|maybe|it is|it's|the|answer is|umm?|hmm+)\b/gi, ' '));
  for (const [r, i] of LETTERS) if (r.test(s) && i < options.length) return i;
  const tagged = s.match(/ (?:option|answer|jawab) (a|b|c) /);
  if (tagged) return 'abc'.indexOf(tagged[1]);
  const said = new Set(s.trim().split(' ')), sets = options.map((o) => norm(o).trim().split(' ').filter(Boolean));
  // Only words that tell the options apart count.
  const score = sets.map((ws, i) => { const own = ws.filter((w) => !sets.some((o, k) => k !== i && o.includes(w))); return own.length ? own.filter((w) => said.has(w)).length / own.length : 0; });
  const best = Math.max(...score), at = score.indexOf(best);
  return best >= 0.6 && score.filter((x) => x > best * 0.6).length === 1 ? at : null;
}

/** A pause sound or a word cut short: nothing to answer. */
export const isFiller = (heard: string) => /^ ((u+m+|u+h+|h+m+|a+h+|e+r+|a+|woh|wo|matlab|like|so|toh|to|well|उम्म*|हम्म*|वो|मतलब|अ+) )+$/.test(norm(heard).replace(/ (?=\S)/g, ' ')) || norm(heard).trim().length < 2;
