import { KIND, MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip, type Kind } from '../card.ts';

const kind = (id: string, en: string, parts: string): Kind => ({ id, en, nodes: [`kind_${id}`], parts: parts.split(' ') });
const KINDS = [
  kind('well', 'a well with one fixed pulley', 'wheel rope load weight pull ways child ring'),
  kind('two', 'two pulleys, a fixed one and one that goes up with the load', 'wheel second rope load weight pull ways child'),
  kind('lever', 'a lever with the load near the fulcrum', 'plank fulcrum near far load weight pull ways child'),
  kind('middle', 'a lever with the fulcrum in the middle, like a seesaw', 'plank fulcrum near far load weight pull ways child'),
];
const CLIPS: Clip[] = [{ id: 'go', file: 'Go', en: 'the one movement of every kind: the child pulls or presses, the load goes up, stays a moment and comes down again' }];

export const PULLEY: Body = {
  id: 'pulley', near: 0.8, glow: { child: 0.3, load: 0.5, plank: 0.6, ring: 0.5 }, inside: [], view: [0.1, 0.14, 1],
  best: { near: { zoom: 170 } },
  words: ['pulley', 'pulleys', 'lever', 'levers', 'fulcrum', 'simple machine', 'simple machines', 'ghirni', 'ghirniyan', 'uttolak', 'charkhi kuein'],
  stems: ['घिरनी', 'घिरनि', 'उत्तोलक', 'पुली', 'लीवर', 'কপিকল', 'কপিকল লিভার', 'கப்பி', 'நெம்புகோல்', 'కప్పీ', 'లీవర్', 'कप्पी', 'कप्प्या', 'तरफ कशी', 'तरफ काम', 'ગરગડી', 'ઉચ્ચાલન', 'ರಾಟೆ', 'ಸನ್ನೆ ಹೇಗೆ', 'ಸನ್ನೆ ಕೆಲಸ', 'കപ്പി', 'ഉത്തോലക', 'ਪੁਲੀ', 'ਲੀਵਰ', 'ପୁଲି', 'ଲିଭର', 'লিভার ভারী', 'লিভার তোল', 'লিভার কপিকল'],
  // The liver has nearly the same name in some languages.
  not: ['liver', 'yakrit', 'যকৃৎ', 'যকৃত', 'রক্ত', 'হজম', 'clever'],
  name: 'Ghirni aur uttolak', ask: 'Ghirni se bhaari cheez uthana aasaan kaise hota hai?', file: '/models/pulley.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  kinds: KINDS, parts: [
    { id: 'wheel', name: 'Ghirni', en: 'fixed pulley', nodes: ['well_wheel', 'two_wheel'] },
    { id: 'second', name: 'Doosri ghirni', en: 'moving pulley', nodes: ['two_second'] },
    { id: 'rope', name: 'Rassi', en: 'rope', nodes: ['well_rope', 'two_rope', 'two_tie'] },
    { id: 'load', name: 'Bojh', en: 'load', nodes: ['well_load', 'two_load', 'lever_load', 'middle_load'] },
    { id: 'weight', name: 'Bojh ka vazan', en: 'weight of the load (red arrow)', nodes: ['well_weight', 'two_weight', 'lever_weight', 'middle_weight'] },
    { id: 'pull', name: 'Lagaya gaya zor', en: 'effort (green arrow)', nodes: ['well_pull', 'two_pull', 'lever_pull', 'middle_pull'] },
    { id: 'ways', name: 'Kitni door chala', en: 'how far the load and the hands go', nodes: ['well_ways', 'two_ways', 'lever_ways', 'middle_ways'] },
    { id: 'child', name: 'Zor lagane wala', en: 'child who pulls or presses', nodes: ['well_child', 'two_child', 'lever_child', 'middle_child'] },
    { id: 'ring', name: 'Kuan', en: 'well', nodes: ['well_ring'] },
    { id: 'plank', name: 'Uttolak ki chhad', en: 'bar of the lever', nodes: ['lever_plank', 'middle_plank'] },
    { id: 'fulcrum', name: 'Aalamb (tikne ki jagah)', en: 'fulcrum', nodes: ['lever_fulcrum', 'middle_fulcrum'] },
    { id: 'near', name: 'Bojh ki bhuja', en: 'load arm', nodes: ['lever_near', 'middle_near'] },
    { id: 'far', name: 'Zor ki bhuja', en: 'effort arm', nodes: ['lever_far', 'middle_far'] },
  ],
  names: {
    hi: ['घिरनी', 'चलने वाली घिरनी', 'रस्सी', 'बोझ', 'बोझ का वज़न', 'लगाया गया ज़ोर', 'कितनी दूर चला', 'ज़ोर लगाने वाला', 'कुआँ', 'उत्तोलक की छड़', 'आलंब', 'बोझ की भुजा', 'ज़ोर की भुजा'],
    bn: ['কপিকল', 'চলন্ত কপিকল', 'দড়ি', 'বোঝা', 'বোঝার ওজন', 'যত জোর দিতে হয়', 'কতটা দূর গেল', 'যে জোর দেয়', 'কুয়ো', 'লিভারের দণ্ড', 'আলম্ব', 'বোঝার দিকের বাহু', 'জোরের দিকের বাহু'],
    ta: ['கப்பி', 'நகரும் கப்பி', 'கயிறு', 'சுமை', 'சுமையின் எடை', 'கொடுக்கும் விசை', 'நகர்ந்த தூரம்', 'இழுப்பவர்', 'கிணறு', 'நெம்புகோல் தண்டு', 'தாங்கு புள்ளி', 'சுமைக் கை', 'விசைக் கை'],
    te: ['కప్పీ', 'కదిలే కప్పీ', 'తాడు', 'బరువు', 'బరువు కిందికి లాగే బలం', 'మనం పెట్టే బలం', 'కదిలిన దూరం', 'బలం పెట్టేవారు', 'బావి', 'లీవర్ కడ్డీ', 'ఆధార బిందువు', 'బరువు వైపు దూరం', 'బలం వైపు దూరం'],
    mr: ['कप्पी', 'हलणारी कप्पी', 'दोरी', 'भार', 'भाराचे वजन', 'लावलेले बल', 'किती अंतर सरकले', 'बल लावणारा', 'विहीर', 'तरफेचा दांडा', 'टेकू', 'भारभुजा', 'बलभुजा'],
    gu: ['ગરગડી', 'ખસતી ગરગડી', 'દોરડું', 'ભાર', 'ભારનું વજન', 'લગાવેલું બળ', 'કેટલું અંતર ખસ્યું', 'બળ લગાવનાર', 'કૂવો', 'ઉચ્ચાલનનો સળિયો', 'આધારબિંદુ', 'ભાર ભુજા', 'બળ ભુજા'],
    kn: ['ರಾಟೆ', 'ಚಲಿಸುವ ರಾಟೆ', 'ಹಗ್ಗ', 'ಭಾರ', 'ಭಾರದ ತೂಕ', 'ಹಾಕುವ ಬಲ', 'ಸಾಗಿದ ದೂರ', 'ಬಲ ಹಾಕುವವರು', 'ಬಾವಿ', 'ಸನ್ನೆಯ ಕೋಲು', 'ಆಧಾರ ಬಿಂದು', 'ಭಾರದ ತೋಳು', 'ಬಲದ ತೋಳು'],
    ml: ['കപ്പി', 'ചലിക്കുന്ന കപ്പി', 'കയർ', 'ഭാരം', 'ഭാരം താഴേക്ക് വലിക്കുന്ന ബലം', 'നമ്മൾ കൊടുക്കുന്ന ബലം', 'നീങ്ങിയ ദൂരം', 'ബലം കൊടുക്കുന്നയാൾ', 'കിണർ', 'ഉത്തോലക ദണ്ഡ്', 'ധാരം', 'രോധഭുജം', 'യത്നഭുജം'],
    pa: ['ਪੁਲੀ', 'ਚੱਲਣ ਵਾਲੀ ਪੁਲੀ', 'ਰੱਸੀ', 'ਭਾਰ', 'ਭਾਰ ਦਾ ਵਜ਼ਨ', 'ਲਾਇਆ ਜ਼ੋਰ', 'ਕਿੰਨੀ ਦੂਰ ਗਿਆ', 'ਜ਼ੋਰ ਲਾਉਣ ਵਾਲਾ', 'ਖੂਹ', 'ਲੀਵਰ ਦੀ ਛੜ', 'ਟੇਕ', 'ਭਾਰ ਵਾਲੀ ਬਾਂਹ', 'ਜ਼ੋਰ ਵਾਲੀ ਬਾਂਹ'],
    od: ['ପୁଲି', 'ଚଳନ୍ତା ପୁଲି', 'ଦଉଡ଼ି', 'ବୋଝ', 'ବୋଝର ଓଜନ', 'ଲଗାଯାଇଥିବା ବଳ', 'କେତେ ଦୂର ଗଲା', 'ବଳ ଲଗାଉଥିବା ଲୋକ', 'କୂଅ', 'ଲିଭରର ଦଣ୍ଡ', 'ଆଲମ୍ବ', 'ବୋଝ ବାହୁ', 'ବଳ ବାହୁ'],
  },
  clips: CLIPS, knobs: [KIND(KINDS), MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'Four things, one at a time; move=go works in every one: the child pulls or presses, the load goes up, and comes down again. In every kind the red arrow is the weight of the load and the green arrow is how strongly the child has to pull or press; the longer, the stronger. The red bracket at the side is how far the load goes, the green one how far the hands go. "5 kg" at the green arrow means: a pull as strong as the weight of 5 kg. kind=well: one fixed pulley. The bucket with water weighs 10 kg and the child has to pull just as strongly, 10 kg; the bucket rises by exactly as much rope as the child pulls down. So one fixed pulley does NOT make the load lighter. It changes the direction: you pull down instead of up, and pulling down is easier, because your own weight helps, and nobody has to bend over the edge of the well. The well is cut open in front, so that the bucket can be seen. kind=two: one end of the rope is tied to the beam. The rope goes down, round the blue pulley, which hangs in the rope and carries the load, up again over the red fixed pulley and down to the hand. Now two pieces of rope carry the load, each half of it: a pull of 5 kg is enough for 10 kg. But the hand goes twice as far, 2 metres of rope for each metre of height. Nothing is given for free: half the pull, twice the way. The blue pulley goes up with the load; the piece of rope at the beam stands still. With more pulleys, as in a crane, it needs still less pull and still more rope. kind=lever: a bar that turns on a fixed point, the fulcrum. The load of 30 kg is 1 part away from it (red strip), the hands are 3 parts away (green strip, marks on the bar): so a third is enough, 10 kg, but the hands go three times as far as the load. Rule: load times its distance = effort times its distance. A crowbar, scissors, a bottle opener and the handle of a hand pump work like that. kind=middle: the fulcrum is in the middle, like on a seesaw or a balance: both sides are equally far away, so 10 kg needs 10 kg. On a seesaw a light child can lift a heavy one by sitting further out. Left out: the weight of the rope, of the blue pulley and of the bar, and friction, so that in truth a little more pull is needed. The model does NOT show pulling hand over hand, gears, a ramp, or levers with the fulcrum at one end. The colours are not real.',
  tries: ['Ek ghirni se kheench kar dikhao', 'Do ghirniyan lagao toh?', 'Uttolak se bhaari patthar uthao', 'Aalamb beech mein ho toh kya hoga?'],
};
