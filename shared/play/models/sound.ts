import { KIND, MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip, type Kind } from '../card.ts';

const kind = (id: string, en: string, parts: string): Kind => ({ id, en, nodes: [id], parts: parts.split(' ') });
const KINDS = [
  kind('travel', 'a loudspeaker, the air, and a child who hears it', 'speaker air one squeeze child'),
  kind('pitch', 'a high (shrill) sound above and a deep sound below, equally fast', 'shrill deep squeeze'),
  kind('loudness', 'a soft sound above and a loud sound below, of the same pitch', 'soft loud squeeze'),
  kind('space', 'the same loudspeaker in a glass tube with air (above) and in one without air (below)', 'speaker air squeeze empty child'),
  kind('shout', 'a child who shouts at a wall, and the echo that comes back', 'air one squeeze echo barrier child'),
];
const CLIPS: Clip[] = [{ id: 'go', file: 'Go', en: 'the one movement of every kind: the sound is on. In shout it is one short shout: out to the wall and back, then silence, and again' }];

export const SOUND: Body = {
  id: 'sound', near: 0.85, glow: { air: 0.5, child: 0.3, deep: 0.3, shrill: 0.3, soft: 0.3, loud: 0.3, squeeze: 0.8, barrier: 0.5 }, inside: [], view: [0.1, 0.15, 1],
  best: { one: { zoom: 190 }, squeeze: { move: 1 }, echo: { move: 1, moment: 57 } },
  words: ['sound', 'sounds', 'sound waves', 'sound air', 'sound space', 'sound travel', 'sound travels', 'echo', 'echoes', 'loudness', 'voice deep', 'voice shrill', 'pitch sound', 'pitch voice', 'awaaz', 'awaz', 'aawaz', 'aawaaz', 'avaaz', 'dhwani', 'dhvani', 'goonj', 'gunj', 'ஒலி', 'ஒலியை', 'ஒலியின்', 'சத்தம்', 'ধ্বনি', 'শব্দ তরঙ্গ'],
  stems: ['ध्वनि', 'आवाज', 'गूँज', 'गूंज', 'प्रतिध्वनि', 'শব্দ হাওয়া', 'শব্দ বাতাস', 'শব্দ বায়ু', 'শব্দ মহাকাশ', 'শব্দ তরঙ্গ', 'শব্দতরঙ্গ', 'প্রতিধ্বনি', 'গলা মোটা', 'গলা সরু', 'ஒலி அலை', 'எதிரொலி', 'குரல் கீச்சு', 'குரல் கன', 'சத்தம் கேட்', 'ధ్వని', 'శబ్ద', 'ప్రతిధ్వని', 'గొంతు కీచు', 'ध्वनी', 'प्रतिध्वनी', 'અવાજ', 'ધ્વનિ', 'પડઘ', 'ಶಬ್ದ ಗಾಳಿ', 'ಶಬ್ದ ಬಾಹ್ಯಾಕಾಶ', 'ಶಬ್ದ ತರಂಗ', 'ಧ್ವನಿ', 'ಪ್ರತಿಧ್ವನಿ', 'ശബ്ദ', 'മാറ്റൊലി', 'പ്രതിധ്വനി', 'ਆਵਾਜ਼', 'ਅਵਾਜ਼', 'ਧੁਨੀ', 'ਗੂੰਜ', 'ଶବ୍ଦ ପବନ', 'ଶବ୍ଦ ବାୟୁ', 'ଶବ୍ଦ ମହାକାଶ', 'ଶବ୍ଦ ତରଙ୍ଗ', 'ପ୍ରତିଧ୍ୱନି', 'ସ୍ୱର ମୋଟା', 'ସ୍ୱର ସରୁ'],
  // How the ear hears, and the way of the sound into it, is about the ear; the sounds of letters are about language.
  not: ['ear', 'kaan', 'कान', 'কান', 'காது', 'చెవి', 'કાન', 'ಕಿವಿ', 'ചെവി', 'ਕੰਨ', 'କାନ', 'letter', 'phonic', 'alphabet', 'vowel', 'akshar', 'वर्ण', 'sleep', 'track', 'cricket', 'path', 'raasta', 'रास्ता', 'मार्ग', 'રસ્તો', 'വഴി', 'ਰਾਹ', 'பாதை', 'దారి'],
  name: 'Awaaz', ask: 'Awaaz hawa mein kaise chalti hai?', file: '/models/sound.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  kinds: KINDS, parts: [
    { id: 'speaker', name: 'Loudspeaker', en: 'loudspeaker', nodes: ['travel_speaker', 'space_speakers'] },
    { id: 'air', name: 'Hawa ke kan', en: 'particles of air', nodes: ['travel_air', 'space_air', 'shout_air'] },
    { id: 'one', name: 'Ek kan', en: 'one single particle', nodes: ['travel_one', 'shout_one'] },
    { id: 'squeeze', name: 'Dabi hui hawa', en: 'squeezed air', nodes: ['travel_zones', 'pitch_zones', 'loudness_zones', 'space_zones', 'shout_zones'] },
    { id: 'child', name: 'Sunne wala', en: 'the one who hears', nodes: ['travel_child', 'space_children', 'shout_child'] },
    { id: 'shrill', name: 'Patli awaaz', en: 'high (shrill) sound', nodes: ['pitch_shrill'] },
    { id: 'deep', name: 'Moti awaaz', en: 'deep sound', nodes: ['pitch_deep'] },
    { id: 'soft', name: 'Dheemi awaaz', en: 'soft sound', nodes: ['loudness_soft'] },
    { id: 'loud', name: 'Tez awaaz', en: 'loud sound', nodes: ['loudness_loud'] },
    { id: 'empty', name: 'Bina hawa ki nali', en: 'tube without air', nodes: ['space_empty'] },
    { id: 'barrier', name: 'Deewar', en: 'wall', nodes: ['shout_bricks'] },
    { id: 'echo', name: 'Goonj', en: 'echo', nodes: ['shout_echo'] },
  ],
  names: {
    hi: ['लाउडस्पीकर', 'हवा के कण', 'एक कण', 'दबी हुई हवा', 'सुनने वाला', 'पतली आवाज़', 'मोटी आवाज़', 'धीमी आवाज़', 'तेज़ आवाज़', 'बिना हवा की नली', 'दीवार', 'गूँज'],
    bn: ['লাউডস্পিকার', 'বাতাসের কণা', 'একটি কণা', 'চাপ খাওয়া বাতাস', 'যে শুনছে', 'সরু আওয়াজ', 'মোটা আওয়াজ', 'আস্তে আওয়াজ', 'জোরে আওয়াজ', 'বাতাসহীন নল', 'দেওয়াল', 'প্রতিধ্বনি'],
    ta: ['ஒலிபெருக்கி', 'காற்றுத் துகள்கள்', 'ஒரு துகள்', 'நெருக்கப்பட்ட காற்று', 'கேட்பவர்', 'கீச்சு ஒலி', 'கனத்த ஒலி', 'மெல்லிய ஒலி', 'உரத்த ஒலி', 'காற்று இல்லாத குழாய்', 'சுவர்', 'எதிரொலி'],
    te: ['లౌడ్ స్పీకర్', 'గాలి కణాలు', 'ఒక కణం', 'నొక్కుకున్న గాలి', 'వినేవారు', 'కీచు శబ్దం', 'బొంగురు శబ్దం', 'చిన్న శబ్దం', 'పెద్ద శబ్దం', 'గాలి లేని గొట్టం', 'గోడ', 'ప్రతిధ్వని'],
    mr: ['लाउडस्पीकर', 'हवेचे कण', 'एक कण', 'दाबलेली हवा', 'ऐकणारा', 'बारीक आवाज', 'जाड आवाज', 'हळू आवाज', 'मोठा आवाज', 'हवा नसलेली नळी', 'भिंत', 'प्रतिध्वनी'],
    gu: ['લાઉડસ્પીકર', 'હવાના કણો', 'એક કણ', 'દબાયેલી હવા', 'સાંભળનાર', 'તીણો અવાજ', 'જાડો અવાજ', 'ધીમો અવાજ', 'મોટો અવાજ', 'હવા વગરની નળી', 'દીવાલ', 'પડઘો'],
    kn: ['ಧ್ವನಿವರ್ಧಕ', 'ಗಾಳಿಯ ಕಣಗಳು', 'ಒಂದು ಕಣ', 'ಒತ್ತಿದ ಗಾಳಿ', 'ಕೇಳುವವರು', 'ಕೀರಲು ಧ್ವನಿ', 'ದಪ್ಪ ಧ್ವನಿ', 'ಮೆಲು ಧ್ವನಿ', 'ಜೋರು ಧ್ವನಿ', 'ಗಾಳಿಯಿಲ್ಲದ ಕೊಳವೆ', 'ಗೋಡೆ', 'ಪ್ರತಿಧ್ವನಿ'],
    ml: ['ഉച്ചഭാഷിണി', 'വായുവിലെ കണങ്ങൾ', 'ഒരു കണം', 'ഞെരുങ്ങിയ വായു', 'കേൾക്കുന്നയാൾ', 'നേർത്ത ശബ്ദം', 'കനത്ത ശബ്ദം', 'പതിഞ്ഞ ശബ്ദം', 'ഉച്ചത്തിലുള്ള ശബ്ദം', 'വായുവില്ലാത്ത കുഴൽ', 'മതിൽ', 'മാറ്റൊലി'],
    pa: ['ਲਾਊਡਸਪੀਕਰ', 'ਹਵਾ ਦੇ ਕਣ', 'ਇੱਕ ਕਣ', 'ਦੱਬੀ ਹੋਈ ਹਵਾ', 'ਸੁਣਨ ਵਾਲਾ', 'ਪਤਲੀ ਆਵਾਜ਼', 'ਮੋਟੀ ਆਵਾਜ਼', 'ਹੌਲੀ ਆਵਾਜ਼', 'ਉੱਚੀ ਆਵਾਜ਼', 'ਬਿਨਾਂ ਹਵਾ ਵਾਲੀ ਨਲੀ', 'ਕੰਧ', 'ਗੂੰਜ'],
    od: ['ଲାଉଡସ୍ପିକର', 'ପବନର କଣିକା', 'ଗୋଟିଏ କଣିକା', 'ଚାପି ହୋଇଥିବା ପବନ', 'ଶୁଣୁଥିବା ଲୋକ', 'ସରୁ ଶବ୍ଦ', 'ମୋଟା ଶବ୍ଦ', 'ଧୀର ଶବ୍ଦ', 'ଜୋର ଶବ୍ଦ', 'ପବନ ନଥିବା ନଳୀ', 'କାନ୍ଥ', 'ପ୍ରତିଧ୍ୱନି'],
  },
  clips: CLIPS, knobs: [KIND(KINDS), MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'Five things, one at a time. move=0 is silence: the air is spread evenly. move=go puts the sound on, in every kind. kind=travel: the cone of the loudspeaker shakes forwards and backwards and pushes the air next to it. The pushed particles push the next ones, and so on, until the push reaches the ear. The yellow zones, where the air is squeezed, travel from the loudspeaker to the ear; between them the air is thinner. The particles themselves do NOT travel: look at the single red one, it only shakes forwards and backwards on its small red line. So sound is not wind. The rings at the ear mean that it is heard. For a voice, the vocal cords in the throat shake instead of the cone. kind=pitch: a deep sound shakes slowly, and its squeezed zones are far apart; a high, shrill sound shakes quickly, here three times as often, and its zones are close together. Both travel equally fast. Longer and thicker vocal cords shake more slowly: that makes a voice deep. How often it shakes in one second is the frequency, in hertz. kind=loudness: the same pitch, so the zones are equally far apart, but in the loud sound everything shakes further and the air is squeezed more. Loud is not high, and soft is not deep. kind=space: both loudspeakers shake in the same way. In the upper tube there is air, and the sound goes through. In the lower one there is no air, nothing is there that could be pushed on, and the child hears nothing. Space is like that; astronauts talk by radio, which needs no air. kind=shout: one shout goes to the wall (yellow), the wall throws it back, and it comes again to the child (red): the echo. Sound goes about 340 metres in a second in air. To hear the echo apart from the shout, the wall has to be at least about 17 metres away; in a small room the two run together. Sound also goes through water and solid things, and faster than through air; that is not shown. Not true to life: far slower and far fewer particles than in real air, the particles really also fly about in all directions all the time, and they shake much less far than drawn. Sound really spreads to all sides, here only one straight piece of it is shown. The glass tube in space would itself carry a little sound. The yellow and red colours are only a help for the eye. The zones and the echo are only there with move=go. The model does NOT show the inside of the ear, vocal cords, or a wave line.',
  tries: ['Awaaz chalu karo', 'Ek kan kya karta hai?', 'Moti aur patli awaaz mein farak dikhao', 'Space mein awaaz kyun nahi hoti?', 'Goonj dikhao'],
};
