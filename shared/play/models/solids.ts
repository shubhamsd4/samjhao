import { KIND, MOMENT, TURNS, ZOOM, type Body, type Kind } from '../card.ts';

const kind = (id: string, en: string, parts: string): Kind => ({ id, en, nodes: [id], parts: parts.split(' ') });
const KINDS = [
  kind('cube', 'cube', 'face edge corner'),
  kind('cuboid', 'cuboid (box)', 'face edge corner'),
  kind('cylinder', 'cylinder', 'curved base edge height radius'),
  kind('cone', 'cone', 'curved base edge corner height radius slant'),
  kind('sphere', 'sphere (ball)', 'curved radius'),
  kind('pyramid', 'square pyramid', 'face base edge corner height slant'),
  kind('tetrahedron', 'triangular pyramid (tetrahedron)', 'face base edge corner height'),
  kind('prism', 'triangular prism', 'face base edge corner height'),
], nodes = (part: string) => KINDS.filter((k) => k.parts.includes(part)).map((k) => `${k.id}_${part}`), SKIN = ['face', 'curved', 'base'];

export const SOLID: Body = {
  id: 'solids',
  words: ['cube', 'cubes', 'cuboid', 'cuboids', 'cylinder', 'cylinders', 'sphere', 'spheres', 'pyramid', 'pyramids', 'prism', 'prisms', 'tetrahedron', 'polyhedron', 'solid shapes', '3d shapes', 'ghan', 'ghanabh', 'belan', 'shanku', 'gola', 'घन', 'घनाभ', 'बेलन', 'शंकु', 'गोला', 'पिरामिड', 'प्रिज्म', 'ঘনক', 'আয়তঘন', 'বেলন', 'চোঙ', 'শঙ্কু', 'গোলক', 'প্রিজম', 'பிரமிடு', 'கனசதுரம்', 'கனசெவ்வகம்', 'உருளை', 'கூம்பு', 'கோளம்', 'ఘనం', 'దీర్ఘఘనం', 'స్థూపం', 'శంఖువు', 'గోళం', 'इष्टिकाचिती', 'वृत्तचिती', 'સમઘન', 'લંબઘન', 'નળાકાર', 'શંકુ', 'ગોળો', 'પિરામિડ', 'ಘನ', 'ಆಯತಘನ', 'ಸಿಲಿಂಡರ್', 'ಶಂಕು', 'ಗೋಳ', 'ക്യൂബ്', 'സിലിണ്ടർ', 'വൃത്തസ്തൂപിക', 'ഗോളം', 'വൃത്തസ്തംഭം', 'ਘਣ', 'ਘਣਾਵ', 'ਬੇਲਣ', 'ਸ਼ੰਕੂ', 'ਗੋਲਾ', 'ଘନ', 'ଆୟତଘନ', 'ସିଲିଣ୍ଡର', 'ଶଙ୍କୁ', 'ଗୋଲକ', '3d shape', 'solid shape', 'solid figures', 'three dimensional shapes', 'cone', 'cones', 'faces edges', 'edges vertices', 'thos aakar', 'thos akriti', 'thos aakriti', 'ठोस आकार', 'ठोस आकृतियाँ', 'உருளையின்', 'சிலிண்டர்'],
  stems: ['घनाभ', 'शंकू', 'शंकु', 'বেলনের', 'শঙ্কুর', 'ঘনকের', 'গোলকের', 'கனசதுர', 'கனசெவ்வக', 'உருளையி', 'கூம்பி', 'கோளத்', 'పిరమిడ', 'స్థూపా', 'శంఖువ', 'સમઘનન', 'નળાકારન', 'શંકુન', 'ಸಿಲಿಂಡರಿ', 'ಶಂಕುವಿ', 'സിലിണ്ടറ', 'സ്തൂപിക', 'त्रिविमीय', 'আয়তঘন', 'ঘনক', 'ত্রিমাত্রিক', 'শঙ্কু', 'கனச்செவ்வக', 'முப்பரிமாண', 'கூம்பு', 'దీర్ఘఘన', 'శంఖువు', 'త్రిమితీయ', 'इष्टिकाचिती', 'वृत्तचिती', 'त्रिमितीय', 'લંબઘન', 'નળાકાર', 'શંકુ', 'ત્રિપરિમાણ', 'ಆಯತಘನ', 'ಶಂಕು', 'ಘನಾಕೃತಿ', 'ത്രിമാന', 'വൃത്തസ്തംഭ', 'വൃത്തസ്തൂപിക', 'ਘਣਾਵ', 'ਵੇਲਣ', 'ਸ਼ੰਕੂ', 'ଆୟତଘନ', 'ଶଙ୍କୁ', 'ତ୍ରିମାତ୍ରିକ', 'സമചതുരക്കട്ട', 'ചതുരക്കട്ട', '3d आक', '3d আক', '3d வடிவ', '3d ఆక', '3d આક', '3d ಆಕ', '3d രൂപ', '3d ਆਕ', '3d ଆକ'],
  // An engine's or gas cylinder, the pyramids of Egypt, light in a glass prism, and the air around the Earth.
  not: ['engine', 'इंजन', 'इंजिन', 'gas', 'lpg', 'egypt', 'misr', 'मिस्र', 'giza', 'light', 'prakash', 'प्रकाश', 'refraction', 'dispersion', 'atmosphere', 'food', 'ecolog', 'ice', 'population', 'rainbow', 'spectrum', 'rubik', 'influence', 'maslow', 'ਮਿਸਰ', 'মিশর', 'எகிப்த'],
  inside: [], name: 'Thos aakaar', ask: 'Cube ko kholkar uska net kaise banta hai?', file: '/models/solids.glb',
  credit: 'Rakib Ul Hasan Rabin, Science', source: 'https://github.com/RuHRabin/Science', licence: 'MIT', changed: 'moves',
  kinds: KINDS, near: 1, view: [0.55, 0.42, 1], clears: { height: SKIN, radius: SKIN, slant: SKIN },
  parts: [
    { id: 'face', name: 'Falak (face)', en: 'flat faces', nodes: nodes('face') },
    { id: 'curved', name: 'Gol satah', en: 'curved surface', nodes: nodes('curved') },
    { id: 'base', name: 'Aadhaar (base)', en: 'base', nodes: nodes('base') },
    { id: 'edge', name: 'Kinara (edge)', en: 'edges', nodes: nodes('edge') },
    { id: 'corner', name: 'Kona (vertex)', en: 'corners (vertices)', nodes: nodes('corner') },
    { id: 'height', name: 'Oonchai', en: 'height', nodes: nodes('height') },
    { id: 'radius', name: 'Trijya (radius)', en: 'radius', nodes: nodes('radius') },
    { id: 'slant', name: 'Tirchhi oonchai', en: 'slant height', nodes: nodes('slant') },
  ],
  names: {
    hi: ['फलक', 'वक्र पृष्ठ', 'आधार', 'किनारे', 'शीर्ष', 'ऊँचाई', 'त्रिज्या', 'तिर्यक ऊँचाई'],
    bn: ['সমতল', 'বক্রতল', 'ভূমি', 'ধার', 'শীর্ষবিন্দু', 'উচ্চতা', 'ব্যাসার্ধ', 'তির্যক উচ্চতা'],
    ta: ['முகங்கள்', 'வளைபரப்பு', 'அடிப்பக்கம்', 'விளிம்புகள்', 'உச்சிகள்', 'உயரம்', 'ஆரம்', 'சாயுயரம்'],
    te: ['ముఖాలు', 'వక్రతలం', 'భూమి', 'అంచులు', 'శీర్షాలు', 'ఎత్తు', 'వ్యాసార్థం', 'ఏటవాలు ఎత్తు'],
    mr: ['पृष्ठे', 'वक्रपृष्ठ', 'तळ', 'कडा', 'शिरोबिंदू', 'उंची', 'त्रिज्या', 'तिरकस उंची'],
    gu: ['ફલક', 'વક્રસપાટી', 'પાયો', 'ધાર', 'શિરોબિંદુ', 'ઊંચાઈ', 'ત્રિજ્યા', 'ત્રાંસી ઊંચાઈ'],
    kn: ['ಮುಖಗಳು', 'ವಕ್ರ ಮೇಲ್ಮೈ', 'ಪಾದ', 'ಅಂಚುಗಳು', 'ಶೃಂಗಗಳು', 'ಎತ್ತರ', 'ತ್ರಿಜ್ಯ', 'ಓರೆ ಎತ್ತರ'],
    ml: ['മുഖങ്ങൾ', 'വക്രതലം', 'പാദം', 'വക്കുകൾ', 'മൂലകൾ', 'ഉയരം', 'ആരം', 'ചരിവുയരം'],
    pa: ['ਫਲਕ', 'ਵਕਰ ਸਤ੍ਹਾ', 'ਆਧਾਰ', 'ਕਿਨਾਰੇ', 'ਸਿਖਰ', 'ਉਚਾਈ', 'ਅਰਧ ਵਿਆਸ', 'ਤਿਰਛੀ ਉਚਾਈ'],
    od: ['ପାର୍ଶ୍ୱ', 'ବକ୍ରପୃଷ୍ଠ', 'ଭୂମି', 'ଧାର', 'ଶୀର୍ଷବିନ୍ଦୁ', 'ଉଚ୍ଚତା', 'ବ୍ୟାସାର୍ଦ୍ଧ', 'ତିର୍ଯ୍ୟକ ଉଚ୍ଚତା'],
  },
  knobs: [KIND(KINDS), { ...MOMENT, label: 'Kholo', free: undefined, means: 'unfolds the solid into its flat net, as paper that is cut open: 0 is the closed solid, 50 half open, 100 the flat net. A sphere has no net and stays as it is. Go back to 0 to speak about height, radius or the closed shape' }, ...TURNS, ZOOM],
  best: { height: { moment: 0 }, radius: { moment: 0 }, slant: { moment: 0 } },
  facts: 'The solids of school mathematics, one at a time. Coloured: faces; dark rods: edges; dark balls: corners (vertices). To count edges and corners at the back, hide=face,base,curved leaves only the rods and balls. Cube: 6 equal square faces, 12 edges, 8 corners; surface 6a², volume a³. Cuboid: 6 rectangular faces, 12 edges, 8 corners; surface 2(lb + bh + hl), volume l × b × h. Cylinder: 2 flat round bases and 1 curved surface, 2 curved edges, no corner; its net is a rectangle and two circles, and the long side of the rectangle is as long as the circle is round, 2πr; curved surface 2πrh, whole surface 2πr(r + h), volume πr²h. Cone: 1 flat round base, 1 curved surface, 1 curved edge, 1 corner (the tip); its net is a part of a circle, whose radius is the slant height l, and a circle; l² = r² + h²; curved surface πrl, volume ⅓πr²h: a third of the cylinder with the same base and height. Sphere: 1 curved surface, no edge, no corner; surface 4πr², volume 4/3 πr³; the thin dark rings are only guide lines. Square pyramid: 1 square base and 4 triangles, so 5 faces, 8 edges, 5 corners. Triangular pyramid: 4 triangles, one of them the base, 6 edges, 4 corners; here all are equal, a regular tetrahedron. Triangular prism: 2 equal triangles as bases and 3 rectangles, so 5 faces, 9 edges, 6 corners; here it stands on a triangle. For the solids with flat faces: faces + corners − edges = 2 (Euler). Lighting height (red), radius (blue) or slant height (green) takes the faces away, so that the line inside can be seen; in a cone the three lines make a right triangle. The lines are not there while it is unfolded. The size on the screen says nothing: the net is drawn smaller only so that it fits. The model does NOT show measures or numbers, a hemisphere, a frustum, other prisms, solids cut through, or a solid being filled: say so if asked. Its measures cannot be changed.',
  tries: ['Cube ko kholkar net dikhao', 'Cone ka radius, height aur slant height dikhao', 'Prism ke kitne kinare hain?', 'Cylinder kholne par kya banta hai?'],
};
