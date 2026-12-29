import { TURNS, type Body } from '../card.ts';

export const HEART: Body = {
  id: 'heart', words: ['heart', 'hearts', 'heartbeat', 'cardiac', 'ventricle', 'ventricles', 'atrium', 'atria', 'dil', 'dhadkan', 'दिल', 'धड़कन', 'हार्ट', 'হার্ট', 'ஹார்ட்', 'హార్ట్', 'હાર્ટ', 'ಹಾರ್ಟ್', 'ഹാർട്ട്', 'ਦਿਲ', 'ਹਾਰਟ', 'ହାର୍ଟ'], stems: ['हृदय', 'হৃদ', 'হৃৎ', 'இதய', 'గుండె', 'హృదయ', 'હૃદય', 'ಹೃದಯ', 'ഹൃദയ', 'ହୃଦ', 'ହୃତ୍ପିଣ୍ଡ', 'ହୃତପିଣ୍ଡ'], inside: ['septum', 'tricuspid', 'pulmonary', 'mitral', 'aortic', 'papillary'], best: { pulmonary: { open: 40 } }, name: 'Dil', ask: 'Dil khoon ko ek hi taraf kaise dhakelta hai?', file: '/models/heart.glb',
  credit: 'Human Reference Atlas, heart-female v1.3', source: 'https://humanatlas.io/3d-reference-library', licence: 'CC BY 4.0', changed: 'moves', viewer: 'heart',
  parts: [
    { id: 'ra', name: 'Right atrium', en: 'right atrium', nodes: ['VH_F_right_cardiac_atrium'] },
    { id: 'rv', name: 'Right ventricle', en: 'right ventricle', nodes: ['VH_F_right_ventricle'] },
    { id: 'la', name: 'Left atrium', en: 'left atrium', nodes: ['VH_F_left_cardiac_atrium'] },
    { id: 'lv', name: 'Left ventricle', en: 'left ventricle', nodes: ['VH_F_left_ventricle'] },
    { id: 'septum', name: 'Beech ki deewar', en: 'interventricular septum', nodes: ['VH_F_interventricular_septum'] },
    { id: 'tricuspid', name: 'Tricuspid valve', en: 'tricuspid valve', nodes: ['VH_F_tricuspid_valve'] },
    { id: 'pulmonary', name: 'Pulmonary valve', en: 'pulmonary valve', nodes: ['VH_F_pulmonary_valve'] },
    { id: 'mitral', name: 'Mitral valve', en: 'mitral valve', nodes: ['VH_F_mitral_valve'] },
    { id: 'aortic', name: 'Aortic valve', en: 'aortic valve', nodes: ['VH_F_aortic_valve'] },
    { id: 'papillary', name: 'Papillary muscles', en: 'papillary muscles', nodes: ['VH_F_papillary_muscle_of_heart_ant', 'VH_F_papillary_muscle_of_heart_antlat', 'VH_F_papillary_muscle_of_heart_med', 'VH_F_papillary_muscle_of_heart_pos', 'VH_F_papillary_muscle_of_heart_posmed'] },
  ],
  names: {
    hi: ['दायाँ एट्रियम', 'दायाँ वेंट्रिकल', 'बायाँ एट्रियम', 'बायाँ वेंट्रिकल', 'बीच की दीवार', 'ट्राइकस्पिड वाल्व', 'पल्मोनरी वाल्व', 'माइट्रल वाल्व', 'एओर्टिक वाल्व', 'पैपिलरी मांसपेशियाँ'],
    bn: ['ডান অ্যাট্রিয়াম', 'ডান ভেন্ট্রিকল', 'বাঁ অ্যাট্রিয়াম', 'বাঁ ভেন্ট্রিকল', 'মাঝের দেয়াল', 'ট্রাইকাসপিড ভালভ', 'পালমোনারি ভালভ', 'মাইট্রাল ভালভ', 'অ্যাওর্টিক ভালভ', 'প্যাপিলারি পেশি'],
    ta: ['வலது ஏட்ரியம்', 'வலது வென்ட்ரிக்கிள்', 'இடது ஏட்ரியம்', 'இடது வென்ட்ரிக்கிள்', 'நடுச் சுவர்', 'ட்ரைகஸ்பிட் வால்வு', 'பல்மனரி வால்வு', 'மிட்ரல் வால்வு', 'அயோர்டிக் வால்வு', 'பாப்பில்லரி தசைகள்'],
    te: ['కుడి ఏట్రియం', 'కుడి వెంట్రికల్', 'ఎడమ ఏట్రియం', 'ఎడమ వెంట్రికల్', 'మధ్య గోడ', 'ట్రైకస్పిడ్ వాల్వ్', 'పల్మనరీ వాల్వ్', 'మైట్రల్ వాల్వ్', 'అయోర్టిక్ వాల్వ్', 'పాపిల్లరీ కండరాలు'],
    mr: ['उजवं एट्रियम', 'उजवं व्हेंट्रिकल', 'डावं एट्रियम', 'डावं व्हेंट्रिकल', 'मधली भिंत', 'ट्रायकस्पिड व्हॉल्व्ह', 'पल्मोनरी व्हॉल्व्ह', 'मायट्रल व्हॉल्व्ह', 'एओर्टिक व्हॉल्व्ह', 'पॅपिलरी स्नायू'],
    gu: ['જમણું એટ્રિયમ', 'જમણું વેન્ટ્રિકલ', 'ડાબું એટ્રિયમ', 'ડાબું વેન્ટ્રિકલ', 'વચ્ચેની દીવાલ', 'ટ્રાઇકસ્પિડ વાલ્વ', 'પલ્મોનરી વાલ્વ', 'માઇટ્રલ વાલ્વ', 'એઓર્ટિક વાલ્વ', 'પેપિલરી સ્નાયુઓ'],
    kn: ['ಬಲ ಏಟ್ರಿಯಂ', 'ಬಲ ವೆಂಟ್ರಿಕಲ್', 'ಎಡ ಏಟ್ರಿಯಂ', 'ಎಡ ವೆಂಟ್ರಿಕಲ್', 'ಮಧ್ಯದ ಗೋಡೆ', 'ಟ್ರೈಕಸ್ಪಿಡ್ ವಾಲ್ವ್', 'ಪಲ್ಮನರಿ ವಾಲ್ವ್', 'ಮೈಟ್ರಲ್ ವಾಲ್ವ್', 'ಅಯೋರ್ಟಿಕ್ ವಾಲ್ವ್', 'ಪ್ಯಾಪಿಲರಿ ಸ್ನಾಯುಗಳು'],
    ml: ['വലത് ഏട്രിയം', 'വലത് വെൻട്രിക്കിൾ', 'ഇടത് ഏട്രിയം', 'ഇടത് വെൻട്രിക്കിൾ', 'നടുവിലെ ഭിത്തി', 'ട്രൈകസ്പിഡ് വാൽവ്', 'പൾമണറി വാൽവ്', 'മൈട്രൽ വാൽവ്', 'അയോർട്ടിക് വാൽവ്', 'പാപ്പിലറി പേശികൾ'],
    pa: ['ਸੱਜਾ ਐਟ੍ਰੀਅਮ', 'ਸੱਜਾ ਵੈਂਟ੍ਰੀਕਲ', 'ਖੱਬਾ ਐਟ੍ਰੀਅਮ', 'ਖੱਬਾ ਵੈਂਟ੍ਰੀਕਲ', 'ਵਿਚਕਾਰਲੀ ਕੰਧ', 'ਟ੍ਰਾਈਕਸਪਿਡ ਵਾਲਵ', 'ਪਲਮਨਰੀ ਵਾਲਵ', 'ਮਾਈਟ੍ਰਲ ਵਾਲਵ', 'ਏਓਰਟਿਕ ਵਾਲਵ', 'ਪੈਪਿਲਰੀ ਮਾਸਪੇਸ਼ੀਆਂ'],
    od: ['ଡାହାଣ ଆଟ୍ରିଅମ୍', 'ଡାହାଣ ଭେଣ୍ଟ୍ରିକଲ୍', 'ବାମ ଆଟ୍ରିଅମ୍', 'ବାମ ଭେଣ୍ଟ୍ରିକଲ୍', 'ମଝି କାନ୍ଥ', 'ଟ୍ରାଇକସ୍ପିଡ୍ ଭଲ୍ଭ', 'ପଲ୍ମୋନାରୀ ଭଲ୍ଭ', 'ମାଇଟ୍ରାଲ୍ ଭଲ୍ଭ', 'ଏଓର୍ଟିକ୍ ଭଲ୍ଭ', 'ପାପିଲାରୀ ମାଂସପେଶୀ'],
  },
  knobs: [
    { id: 'beat', label: 'Dhadkan', min: 40, max: 190, value: 72, unit: '/min', means: 'heartbeats a minute: about 60 asleep, 72 at rest, 110 walking fast, 160 running hard' },
    { id: 'open', label: 'Andar dekho', min: 0, max: 100, value: 0, unit: '%', means: 'how far the front is cut away: 0 is the whole heart from outside, 100 shows the inside, with the blood moving through it' },
    { id: 'speed', label: 'Raftaar', min: 10, max: 100, value: 100, unit: '%', means: 'speed of time: 100 is real, 20 is slow motion, best to see valves open and shut' },
    ...TURNS,
  ],
  facts: 'Blue dots are blood with little oxygen: body, right atrium, tricuspid valve, right ventricle, pulmonary valve, lungs. Red dots are blood full of oxygen: lungs, left atrium, mitral valve, left ventricle, aortic valve, body. The atria squeeze first, then both ventricles together. The model has no large blood vessels and no coronary arteries: say so if asked to show them. One beat moves about 70 ml.',
  tries: ['Khoon ka poora raasta dikhao', 'Daudne par dil mein kya hota hai?', 'Valve ulta khoon kaise rokta hai?', 'Left side ki deewar moti kyun hai?'],
};
