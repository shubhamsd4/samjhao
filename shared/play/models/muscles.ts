import { MOVE, OPEN, MOMENT, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'squat', file: 'squat', en: 'a squat', uses: ['quads', 'glutes'], helps: ['hamstrings', 'calves'], turn: 40 },
  { id: 'pushup', file: 'push_up', en: 'a push-up', uses: ['chest', 'shoulders', 'triceps'], helps: ['abs'], turn: 55 },
  { id: 'pullup', file: 'chin_up', en: 'a pull-up on a bar, palms towards the face (chin-up)', uses: ['lats', 'biceps'], helps: ['chest', 'trapezius', 'forearms', 'abs'], turn: 145 },
  { id: 'crunch', file: 'crunch', en: 'a crunch, lying on the back and curling the chest up', uses: ['abs'], helps: ['obliques'], turn: 50, tilt: 25 },
  { id: 'jumpingjack', file: 'jumping_jack', en: 'jumping jacks', uses: ['calves', 'shoulders', 'quads', 'glutes'], helps: ['trapezius'], turn: 20 },
];
const node = (id: string) => `muscle_${id}`, MUSCLES = ['chest', 'shoulders', 'biceps', 'triceps', 'forearms', 'abs', 'obliques', 'trapezius', 'lats', 'glutes', 'quads', 'hamstrings', 'calves'];

export const MUSCLE: Body = {
  id: 'muscles',
  words: ['muscle', 'muscles', 'muscular', 'musculoskeletal', 'biceps', 'triceps', 'quadriceps', 'hamstring', 'hamstrings', 'deltoid', 'deltoids', 'glutes', 'squat', 'squats', 'pushup', 'pushups', 'pullup', 'pullups', 'maanspeshi', 'maanspeshiyan', 'manspeshi', 'mansapeshi', 'maspeshi', 'मसल', 'मसल्स', 'बाइसेप्स', 'ट्राइसेप्स', 'बायसेप्स', 'ट्रायसेप्स', 'स्क्वाट', 'पुशअप', 'মাসল', 'বাইসেপস', 'ট্রাইসেপস', 'பைசெப்ஸ்', 'ட்ரைசெப்ஸ்', 'బైసెప్స్', 'ట్రైసెప్స్', 'બાઇસેપ્સ', 'ટ્રાઇસેપ્સ', 'ಬೈಸೆಪ್ಸ್', 'ಟ್ರೈಸೆಪ್ಸ್', 'ബൈസെപ്സ്', 'ട്രൈസെപ്സ്', 'ਬਾਈਸੈਪਸ', 'ਟ੍ਰਾਈਸੈਪਸ', 'ବାଇସେପ୍ସ', 'ଟ୍ରାଇସେପ୍ସ'],
  stems: ['मांसपेश', 'माँसपेश', 'स्नायू', 'পেশি', 'পেশী', 'মাংসপেশ', 'தசை', 'కండర', 'સ્નાયુ', 'માંસપેશ', 'ಸ್ನಾಯು', 'പേശി', 'പേശീ', 'ਮਾਸਪੇਸ਼', 'ਮਾਂਸਪੇਸ਼', 'ମାଂସପେଶ', 'ପେଶୀ'],
  inside: ['bones'], name: 'Maanspeshiyan', ask: 'Squat karte waqt kaun si maanspeshiyan kaam karti hain?', file: '/models/muscles.glb',
  credit: 'human-muscle-rig © 2026 Robin Neubauer, adapted from BodyParts3D © The Database Center for Life Science', source: 'https://github.com/robin38n/human-muscle-rig', licence: 'CC BY 4.0', changed: 'fits',
  clips: CLIPS,
  // Opened, only the skeleton is left.
  cutaway: { goes: [...MUSCLES, 'others', 'tendons', 'skin'].map(node), comes: [] },
  parts: [
    { id: 'chest', name: 'Chhati ki maanspeshiyan', en: 'chest muscles', nodes: [node('chest')] },
    { id: 'shoulders', name: 'Kandhe ki maanspeshiyan', en: 'shoulder muscles', nodes: [node('shoulders')] },
    { id: 'biceps', name: 'Biceps', en: 'biceps', nodes: [node('biceps')] },
    { id: 'triceps', name: 'Triceps', en: 'triceps', nodes: [node('triceps')] },
    { id: 'forearms', name: 'Kalai se kohni tak ki maanspeshiyan', en: 'forearm muscles', nodes: [node('forearms')] },
    { id: 'abs', name: 'Pet ki maanspeshiyan', en: 'stomach muscles', nodes: [node('abs')] },
    { id: 'obliques', name: 'Kamar ke side ki maanspeshiyan', en: 'side waist muscles', nodes: [node('obliques')] },
    { id: 'trapezius', name: 'Upar ki peeth ki maanspeshiyan', en: 'upper back muscles', nodes: [node('trapezius')] },
    { id: 'lats', name: 'Peeth ki chaudi maanspeshiyan', en: 'wide back muscles', nodes: [node('lats')] },
    { id: 'glutes', name: 'Koolhe ki maanspeshiyan', en: 'hip muscles', nodes: [node('glutes')] },
    { id: 'quads', name: 'Jaangh ke aage ki maanspeshiyan', en: 'front thigh muscles', nodes: [node('quads')] },
    { id: 'hamstrings', name: 'Jaangh ke peeche ki maanspeshiyan', en: 'back thigh muscles', nodes: [node('hamstrings')] },
    { id: 'calves', name: 'Pindli ki maanspeshiyan', en: 'calf muscles', nodes: [node('calves')] },
    { id: 'bones', name: 'Haddiyan', en: 'bones', nodes: [node('bones')] },
  ],
  names: {
    hi: ['छाती की मांसपेशियाँ', 'कंधे की मांसपेशियाँ', 'बाइसेप्स', 'ट्राइसेप्स', 'कोहनी से कलाई तक की मांसपेशियाँ', 'पेट की मांसपेशियाँ', 'कमर के बगल की मांसपेशियाँ', 'ऊपरी पीठ की मांसपेशियाँ', 'पीठ की चौड़ी मांसपेशियाँ', 'कूल्हे की मांसपेशियाँ', 'जाँघ के आगे की मांसपेशियाँ', 'जाँघ के पीछे की मांसपेशियाँ', 'पिंडली की मांसपेशियाँ', 'हड्डियाँ'],
    bn: ['বুকের পেশি', 'কাঁধের পেশি', 'বাইসেপস', 'ট্রাইসেপস', 'কনুই থেকে কবজির পেশি', 'পেটের পেশি', 'কোমরের পাশের পেশি', 'পিঠের উপরের পেশি', 'পিঠের চওড়া পেশি', 'নিতম্বের পেশি', 'ঊরুর সামনের পেশি', 'ঊরুর পিছনের পেশি', 'পায়ের ডিমের পেশি', 'হাড়'],
    ta: ['மார்புத் தசைகள்', 'தோள்பட்டைத் தசைகள்', 'பைசெப்ஸ்', 'ட்ரைசெப்ஸ்', 'முன்கைத் தசைகள்', 'வயிற்றுத் தசைகள்', 'இடுப்புப் பக்கத் தசைகள்', 'மேல் முதுகுத் தசைகள்', 'அகன்ற முதுகுத் தசைகள்', 'பிட்டத் தசைகள்', 'தொடையின் முன் தசைகள்', 'தொடையின் பின் தசைகள்', 'கெண்டைக்கால் தசைகள்', 'எலும்புகள்'],
    te: ['ఛాతీ కండరాలు', 'భుజం కండరాలు', 'బైసెప్స్', 'ట్రైసెప్స్', 'ముంజేతి కండరాలు', 'పొట్ట కండరాలు', 'నడుము పక్క కండరాలు', 'వీపు పైభాగం కండరాలు', 'వీపు వెడల్పు కండరాలు', 'పిరుదుల కండరాలు', 'తొడ ముందు కండరాలు', 'తొడ వెనుక కండరాలు', 'పిక్క కండరాలు', 'ఎముకలు'],
    mr: ['छातीचे स्नायू', 'खांद्याचे स्नायू', 'बायसेप्स', 'ट्रायसेप्स', 'कोपर ते मनगटाचे स्नायू', 'पोटाचे स्नायू', 'कमरेच्या बाजूचे स्नायू', 'पाठीचे वरचे स्नायू', 'पाठीचे रुंद स्नायू', 'नितंबाचे स्नायू', 'मांडीचे पुढचे स्नायू', 'मांडीचे मागचे स्नायू', 'पोटरीचे स्नायू', 'हाडं'],
    gu: ['છાતીના સ્નાયુઓ', 'ખભાના સ્નાયુઓ', 'બાઇસેપ્સ', 'ટ્રાઇસેપ્સ', 'કોણીથી કાંડા સુધીના સ્નાયુઓ', 'પેટના સ્નાયુઓ', 'કમરની બાજુના સ્નાયુઓ', 'પીઠના ઉપરના સ્નાયુઓ', 'પીઠના પહોળા સ્નાયુઓ', 'નિતંબના સ્નાયુઓ', 'સાથળના આગળના સ્નાયુઓ', 'સાથળના પાછળના સ્નાયુઓ', 'પિંડીના સ્નાયુઓ', 'હાડકાં'],
    kn: ['ಎದೆಯ ಸ್ನಾಯುಗಳು', 'ಭುಜದ ಸ್ನಾಯುಗಳು', 'ಬೈಸೆಪ್ಸ್', 'ಟ್ರೈಸೆಪ್ಸ್', 'ಮುಂಗೈ ಸ್ನಾಯುಗಳು', 'ಹೊಟ್ಟೆಯ ಸ್ನಾಯುಗಳು', 'ಸೊಂಟದ ಪಕ್ಕದ ಸ್ನಾಯುಗಳು', 'ಬೆನ್ನಿನ ಮೇಲಿನ ಸ್ನಾಯುಗಳು', 'ಬೆನ್ನಿನ ಅಗಲ ಸ್ನಾಯುಗಳು', 'ಪೃಷ್ಠದ ಸ್ನಾಯುಗಳು', 'ತೊಡೆಯ ಮುಂದಿನ ಸ್ನಾಯುಗಳು', 'ತೊಡೆಯ ಹಿಂದಿನ ಸ್ನಾಯುಗಳು', 'ಮೀನಖಂಡದ ಸ್ನಾಯುಗಳು', 'ಮೂಳೆಗಳು'],
    ml: ['നെഞ്ചിലെ പേശികൾ', 'തോളിലെ പേശികൾ', 'ബൈസെപ്സ്', 'ട്രൈസെപ്സ്', 'കൈത്തണ്ടയിലെ പേശികൾ', 'വയറിലെ പേശികൾ', 'അരയുടെ വശത്തെ പേശികൾ', 'മുതുകിന്റെ മുകളിലെ പേശികൾ', 'മുതുകിലെ വീതിയുള്ള പേശികൾ', 'നിതംബത്തിലെ പേശികൾ', 'തുടയുടെ മുന്നിലെ പേശികൾ', 'തുടയുടെ പിന്നിലെ പേശികൾ', 'കാൽവണ്ണയിലെ പേശികൾ', 'അസ്ഥികൾ'],
    pa: ['ਛਾਤੀ ਦੀਆਂ ਮਾਸਪੇਸ਼ੀਆਂ', 'ਮੋਢੇ ਦੀਆਂ ਮਾਸਪੇਸ਼ੀਆਂ', 'ਬਾਈਸੈਪਸ', 'ਟ੍ਰਾਈਸੈਪਸ', 'ਕੂਹਣੀ ਤੋਂ ਗੁੱਟ ਤੱਕ ਦੀਆਂ ਮਾਸਪੇਸ਼ੀਆਂ', 'ਢਿੱਡ ਦੀਆਂ ਮਾਸਪੇਸ਼ੀਆਂ', 'ਲੱਕ ਦੇ ਪਾਸੇ ਦੀਆਂ ਮਾਸਪੇਸ਼ੀਆਂ', 'ਉੱਪਰਲੀ ਪਿੱਠ ਦੀਆਂ ਮਾਸਪੇਸ਼ੀਆਂ', 'ਪਿੱਠ ਦੀਆਂ ਚੌੜੀਆਂ ਮਾਸਪੇਸ਼ੀਆਂ', 'ਚੂਲੇ ਦੀਆਂ ਮਾਸਪੇਸ਼ੀਆਂ', 'ਪੱਟ ਦੇ ਅੱਗੇ ਦੀਆਂ ਮਾਸਪੇਸ਼ੀਆਂ', 'ਪੱਟ ਦੇ ਪਿੱਛੇ ਦੀਆਂ ਮਾਸਪੇਸ਼ੀਆਂ', 'ਪਿੰਨੀ ਦੀਆਂ ਮਾਸਪੇਸ਼ੀਆਂ', 'ਹੱਡੀਆਂ'],
    od: ['ଛାତିର ମାଂସପେଶୀ', 'କାନ୍ଧର ମାଂସପେଶୀ', 'ବାଇସେପ୍ସ', 'ଟ୍ରାଇସେପ୍ସ', 'କହୁଣୀରୁ କଚଟି ଯାଏ ମାଂସପେଶୀ', 'ପେଟର ମାଂସପେଶୀ', 'ଅଣ୍ଟା ପାଖର ମାଂସପେଶୀ', 'ପିଠିର ଉପର ମାଂସପେଶୀ', 'ପିଠିର ଚଉଡ଼ା ମାଂସପେଶୀ', 'ନିତମ୍ବର ମାଂସପେଶୀ', 'ଜଙ୍ଘର ଆଗ ମାଂସପେଶୀ', 'ଜଙ୍ଘର ପଛ ମାଂସପେଶୀ', 'ପେଣ୍ଡାର ମାଂସପେଶୀ', 'ହାଡ଼'],
  },
  knobs: [
    MOVE(CLIPS),
    { ...OPEN, means: '0 shows the muscles, 100 takes them all away and leaves the skeleton, which makes the same movements. Go back to 0 to speak about muscles' },
    SPEED, MOMENT, ...TURNS, ZOOM,
  ],
  facts: "A grown man's body without skin. Red is muscle, cream is bone, whitish is tendon, which ties muscle to bone. A muscle can only pull, never push: it gets shorter and pulls the bone it is tied to, and the joint bends. So muscles work in pairs. The biceps bends the elbow, the triceps on the other side straightens it. The front thigh muscles straighten the knee, the back thigh muscles bend it. Textbook names: chest pectoralis, shoulder deltoid, stomach rectus abdominis, side waist obliques, upper back trapezius, wide back latissimus dorsi, hip gluteus, front thigh quadriceps, back thigh hamstrings, calf gastrocnemius and soleus. Squat: on the way down the front thigh and hip muscles brake, on the way up they push the body up by straightening knees and hips; the inner thigh works too, but is not a part here. Push-up: chest, shoulders and triceps push the floor away, the stomach muscles keep the body straight like a plank. Pull-up: the wide back muscles pull the upper arms down, the biceps bends the elbows, the forearm muscles hold the bar. Crunch: the stomach muscles pull the chest towards the hips. Jumping jack: the calves push off, the shoulders lift the arms. These are the muscles you move at will, tied to bones. The model does not show heart muscle or the smooth muscle of the stomach and gut, no nerves, no blood vessels, no organs, no face muscles, and a muscle does not visibly swell when it works. It has only these five movements: no walking, running, throwing or lifting. Never call an exercise a treatment.",
  tries: ['Squat dikhao, kaun si maanspeshiyan kaam karti hain?', 'Biceps aur triceps saath kaise kaam karte hain?', 'Push-up mein kya hota hai?', 'Sirf haddiyan dikhao'],
};
