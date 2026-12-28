import { KIND, MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip, type Kind } from '../card.ts';

const kind = (id: string, en: string, parts: string): Kind => ({ id, en, nodes: [id], parts: parts.split(' ') });
const KINDS = [
  kind('shortsight', 'an eye that sees far things blurred (short sight), cut in half, and the concave glasses that repair it', 'glasses eye eyelens retina focus rays sight'),
  kind('longsight', 'an eye that sees near things blurred (long sight), cut in half, and the convex glasses that repair it', 'glasses eye eyelens retina focus rays sight object'),
  kind('lenses', 'a convex lens above and a concave lens below', 'convex concave focus rays'),
  kind('mirror', 'a child before a flat mirror, and the image behind it', 'object mirror image rays front side'),
  kind('camera', 'a camera, cut open, that takes a picture of a tree', 'object convex camera sensor image rays'),
];
const CLIPS: Clip[] = [{ id: 'go', file: 'Go', en: 'the one movement of every kind. shortsight, longsight: the glasses are put on and the picture becomes sharp. lenses: light runs along the rays. mirror: the child steps to the mirror and back, and the image does the same. camera: the tree comes closer and goes away, the lens moves so that the picture stays sharp' }];

export const LENS: Body = {
  id: 'lens', near: 0.8, glow: { rays: 0.5, image: 0.35, object: 0.3, sight: 0.08 }, inside: [], best: { focus: { zoom: 170 } }, view: [0.1, 0.13, 1],
  words: ['lens', 'lenses', 'mirror', 'mirrors', 'camera', 'cameras', 'spectacles', 'convex', 'concave', 'myopia', 'hypermetropia', 'glasses sight', 'glasses blurred', 'glasses eye', 'glasses eyes', 'glasses see', 'wear glasses', 'short sight', 'long sight', 'short sighted', 'long sighted', 'chashma', 'chashme', 'chashma aankh', 'chasma', 'darpan', 'aaina', 'aina', 'aaine', 'aine', 'কাচ উল্টো', 'అద్దం', 'అద్దంలో', 'అద్దాలు', 'ಕನ್ನಡಕ', 'ಕನ್ನಡಿ', 'ಮಸೂರ', 'കണ്ണട', 'ਸ਼ੀਸ਼ਾ ਉਲਟਾ', 'ਸ਼ੀਸ਼ੇ ਉਲਟਾ', 'ਸ਼ੀਸ਼ੇ ਲੈੱਨਜ਼'],
  stems: ['चश्म', 'लेंस', 'लेन्स', 'दर्पण', 'आईना', 'आईने', 'आइना', 'आइने', 'कैमर', 'निकट दृष्टि', 'দর্পণ', 'আয়না', 'চশমা', 'লেন্স', 'ক্যামেরা', 'লেন্স আয়না', 'லென்ஸ', 'மூக்குக்கண்ணாடி', 'மூக்குக் கண்ணாடி', 'மூக்கு கண்ணாடி', 'முகம் கண்ணாடி', 'கேமரா', 'கேமிரா', 'கண்ணாடி பிம்ப', 'కళ్లజోడ', 'కళ్ళజోడ', 'కటకం', 'కటకా', 'దర్పణ', 'కెమెరా', 'चष्म', 'भिंग', 'आरसा', 'आरशा', 'आरसे', 'कॅमेर', 'ચશ્મા', 'લેન્સ', 'અરીસ', 'દર્પણ', 'કૅમેર', 'કેમેર', 'ಕನ್ನಡಕದ', 'ಕನ್ನಡಕವ', 'ಕನ್ನಡಿಯ', 'ದರ್ಪಣ', 'ಮಸೂರದ', 'ಮಸೂರವ', 'ಮಸೂರಗ', 'ಕ್ಯಾಮೆರ', 'ಕ್ಯಾಮರ', 'കണ്ണടയ', 'ലെൻസ', 'കണ്ണാടി', 'ദർപ്പണ', 'ക്യാമറ', 'ਐਨਕ', 'ਲੈੱਨਜ਼', 'ਲੈਨਜ਼', 'ਲੈਂਸ', 'ਦਰਪਣ', 'ਕੈਮਰ', 'ଚଷମା', 'ଲେନ୍ସ', 'ଦର୍ପଣ', 'ଆଇନା', 'କ୍ୟାମେରା'],
  // Stars that bend light, cells that copy each other, and cameras that watch people.
  not: ['gravitational', 'neuron', 'cctv', 'sunglass', 'polygon', 'बहुभुज'],
  name: 'Lens aur darpan', ask: 'Chashma dhundhla kaise theek karta hai?', file: '/models/lens.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  kinds: KINDS, parts: [
    { id: 'glasses', name: 'Chashme ka lens', en: 'lens of the glasses', nodes: ['shortsight_glasses', 'longsight_glasses'] },
    { id: 'eye', name: 'Aankh', en: 'eye', nodes: ['shortsight_eye', 'longsight_eye'] },
    { id: 'eyelens', name: 'Aankh ka lens', en: 'lens of the eye', nodes: ['shortsight_eyelens', 'longsight_eyelens'] },
    { id: 'retina', name: 'Retina (parda)', en: 'retina', nodes: ['shortsight_retina', 'longsight_retina'] },
    { id: 'sight', name: 'Jo dikhta hai', en: 'what is seen', nodes: ['shortsight_sight', 'longsight_sight'] },
    { id: 'convex', name: 'Uttal lens (convex)', en: 'convex lens', nodes: ['lenses_convex', 'camera_convex'] },
    { id: 'concave', name: 'Avtal lens (concave)', en: 'concave lens', nodes: ['lenses_concave'] },
    { id: 'focus', name: 'Focus', en: 'focus', nodes: ['shortsight_point', 'longsight_point', 'lenses_point'] },
    { id: 'rays', name: 'Roshni ki kiran', en: 'rays of light', nodes: ['shortsight_rays', 'longsight_rays', 'lenses_raysa', 'lenses_raysb', 'mirror_rays', 'camera_raysa', 'camera_raysb'] },
    { id: 'mirror', name: 'Darpan (aaina)', en: 'mirror', nodes: ['mirror_glass'] },
    { id: 'object', name: 'Saamne ki cheez', en: 'object', nodes: ['mirror_child', 'camera_thing', 'longsight_thing'] },
    { id: 'image', name: 'Pratibimb (image)', en: 'image', nodes: ['mirror_twin', 'camera_image'] },
    { id: 'front', name: 'Aage ka teer', en: 'arrow to the front', nodes: ['mirror_a_front', 'mirror_b_front'] },
    { id: 'side', name: 'Bagal ka teer', en: 'arrow to the side', nodes: ['mirror_a_side', 'mirror_b_side'] },
    { id: 'camera', name: 'Camera', en: 'camera body', nodes: ['camera_box'] },
    { id: 'sensor', name: 'Sensor', en: 'sensor', nodes: ['camera_sensor'] },
  ],
  names: {
    hi: ['चश्मे का लेंस', 'आँख', 'आँख का लेंस', 'रेटिना (पर्दा)', 'जो दिखता है', 'उत्तल लेंस', 'अवतल लेंस', 'फ़ोकस', 'प्रकाश की किरणें', 'दर्पण', 'वस्तु', 'प्रतिबिंब', 'आगे का तीर', 'बगल का तीर', 'कैमरा', 'सेंसर'],
    bn: ['চশমার লেন্স', 'চোখ', 'চোখের লেন্স', 'রেটিনা (পর্দা)', 'যা দেখা যায়', 'উত্তল লেন্স', 'অবতল লেন্স', 'ফোকাস', 'আলোর রশ্মি', 'আয়না', 'বস্তু', 'প্রতিবিম্ব', 'সামনের তির', 'পাশের তির', 'ক্যামেরা', 'সেন্সর'],
    ta: ['மூக்குக் கண்ணாடி லென்ஸ்', 'கண்', 'கண்ணின் லென்ஸ்', 'விழித்திரை', 'தெரியும் காட்சி', 'குவி லென்ஸ்', 'குழி லென்ஸ்', 'குவியம்', 'ஒளிக்கதிர்கள்', 'முகம் பார்க்கும் கண்ணாடி', 'பொருள்', 'பிம்பம்', 'முன்பக்க அம்பு', 'பக்கவாட்டு அம்பு', 'கேமரா', 'சென்சார்'],
    te: ['కళ్లజోడు కటకం', 'కన్ను', 'కంటి కటకం', 'రెటీనా (తెర)', 'కనిపించేది', 'కుంభాకార కటకం', 'పుటాకార కటకం', 'నాభి', 'కాంతి కిరణాలు', 'అద్దం', 'వస్తువు', 'ప్రతిబింబం', 'ముందు వైపు బాణం', 'పక్క వైపు బాణం', 'కెమెరా', 'సెన్సార్'],
    mr: ['चष्म्याचे भिंग', 'डोळा', 'डोळ्याचे भिंग', 'दृष्टिपटल', 'जे दिसते', 'बहिर्वक्र भिंग', 'अंतर्वक्र भिंग', 'नाभी', 'प्रकाशकिरण', 'आरसा', 'वस्तू', 'प्रतिमा', 'पुढचा बाण', 'बाजूचा बाण', 'कॅमेरा', 'सेन्सर'],
    gu: ['ચશ્માંનો લેન્સ', 'આંખ', 'આંખનો લેન્સ', 'રેટિના (પડદો)', 'જે દેખાય છે', 'બહિર્ગોળ લેન્સ', 'અંતર્ગોળ લેન્સ', 'કેન્દ્રબિંદુ', 'પ્રકાશનાં કિરણો', 'અરીસો', 'વસ્તુ', 'પ્રતિબિંબ', 'આગળનું તીર', 'બાજુનું તીર', 'કૅમેરા', 'સેન્સર'],
    kn: ['ಕನ್ನಡಕದ ಮಸೂರ', 'ಕಣ್ಣು', 'ಕಣ್ಣಿನ ಮಸೂರ', 'ಅಕ್ಷಿಪಟ', 'ಕಾಣುವ ನೋಟ', 'ಪೀನ ಮಸೂರ', 'ನಿಮ್ನ ಮಸೂರ', 'ಸಂಗಮ ಬಿಂದು', 'ಬೆಳಕಿನ ಕಿರಣಗಳು', 'ಕನ್ನಡಿ', 'ವಸ್ತು', 'ಪ್ರತಿಬಿಂಬ', 'ಮುಂದಿನ ಬಾಣ', 'ಪಕ್ಕದ ಬಾಣ', 'ಕ್ಯಾಮೆರಾ', 'ಸೆನ್ಸರ್'],
    ml: ['കണ്ണടയുടെ ലെൻസ്', 'കണ്ണ്', 'കണ്ണിലെ ലെൻസ്', 'റെറ്റിന', 'കാണുന്ന കാഴ്ച', 'കോൺവെക്സ് ലെൻസ്', 'കോൺകേവ് ലെൻസ്', 'ഫോക്കസ്', 'പ്രകാശരശ്മികൾ', 'കണ്ണാടി', 'വസ്തു', 'പ്രതിബിംബം', 'മുന്നോട്ടുള്ള അമ്പ്', 'വശത്തേക്കുള്ള അമ്പ്', 'ക്യാമറ', 'സെൻസർ'],
    pa: ['ਐਨਕ ਦਾ ਲੈੱਨਜ਼', 'ਅੱਖ', 'ਅੱਖ ਦਾ ਲੈੱਨਜ਼', 'ਰੈਟੀਨਾ (ਪਰਦਾ)', 'ਜੋ ਦਿਸਦਾ ਹੈ', 'ਉੱਤਲ ਲੈੱਨਜ਼', 'ਅਵਤਲ ਲੈੱਨਜ਼', 'ਫੋਕਸ', 'ਰੌਸ਼ਨੀ ਦੀਆਂ ਕਿਰਨਾਂ', 'ਸ਼ੀਸ਼ਾ', 'ਵਸਤੂ', 'ਪ੍ਰਤੀਬਿੰਬ', 'ਅੱਗੇ ਵਾਲਾ ਤੀਰ', 'ਪਾਸੇ ਵਾਲਾ ਤੀਰ', 'ਕੈਮਰਾ', 'ਸੈਂਸਰ'],
    od: ['ଚଷମାର ଲେନ୍ସ', 'ଆଖି', 'ଆଖିର ଲେନ୍ସ', 'ରେଟିନା (ପରଦା)', 'ଯାହା ଦିଶେ', 'ଉତ୍ତଳ ଲେନ୍ସ', 'ଅବତଳ ଲେନ୍ସ', 'ଫୋକସ', 'ଆଲୋକ ରଶ୍ମି', 'ଦର୍ପଣ', 'ବସ୍ତୁ', 'ପ୍ରତିବିମ୍ବ', 'ଆଗ ତୀର', 'ପାଖ ତୀର', 'କ୍ୟାମେରା', 'ସେନ୍ସର'],
  },
  clips: CLIPS, knobs: [KIND(KINDS), MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM], facts: 'Five things, one at a time; move=go works in every one, and at move=0 it stands still. Light runs from left to right. kind=shortsight: an eye cut in half. Light from a far tree comes in as level rays. In a short-sighted eye it meets too early, before the retina at the back, and spreads out again, so the picture in the round frame is blurred. The glasses wait below. move=go puts them on: a concave lens, thin in the middle, spreads the light a little first, and now it meets exactly on the retina: sharp. kind=longsight: light from a near page would meet only behind the retina (dashed lines), so the page is blurred. move=go puts on a convex lens, thick in the middle, which brings the light together a little first, and it meets on the retina. Glasses do not heal the eye: without them the picture is blurred again. kind=lenses: light bends where it goes into the glass and again where it comes out, because it is slower in glass than in air. The convex lens above brings level rays together in one point, the focus. The concave lens below spreads them, as if they came from one point before the lens (dashed lines). The ray through the middle goes straight on. kind=mirror: light goes from the blue ball to the mirror and bounces off at the same angle to the eye. The eye thinks that it came straight, so the image seems to stand behind the mirror, exactly as far behind it as the child is before it; no light is really there (dashed line). A flat mirror does NOT swap left and right, and not up and down: it swaps front and back. Look at the arrows on the floor: the green ones point to the same side for the child and the image, the red ones to the front point against each other. The hand with the ball is on the same side in both. We only call it left and right because we think of the image as a person who has turned round to us. Writing looks reversed because we turned the paper round to show it to the mirror. kind=camera: every point of the tree sends light through the whole lens, and the lens brings it together again in one point on the sensor: yellow from the top, blue from the foot. The rays cross, so the image on the sensor is upside down, and small. The camera turns the picture the right way up when it shows it. When the tree comes closer the lens has to move away from the sensor to keep it sharp: that is focusing. The eye does it in another way: its lens gets thicker. In the eye too the image is upside down, and the brain makes sense of it. The rays are counted with the lens formula and the law of reflection. Not true to life: the faults of the eyes are far larger than real ones, sizes and distances are not to scale, and all that an eye bends is drawn at its lens, although its clear front, the cornea, bends most. A real light ray is not a line with beads: the beads only show which way it goes, light is far too fast to see. The model does NOT show curved mirrors, a shutter, film, or the lens of the eye changing.',
  tries: ['Chashma laga kar dikhao', 'Lens roshni ko kaise modta hai?', 'Darpan mein ulta kyun dikhta hai?', 'Camera ke andar photo ulti kyun banti hai?'],
};
