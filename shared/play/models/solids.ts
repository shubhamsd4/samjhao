import { TURNS, ZOOM, type Body } from '../card.ts';

export const SOLIDS: Body = {
  id: 'solids', near: 0.24, glow: 0.2, inside: [], view: [0, 0.05, 1],
  words: ['3d shapes', '3d shape', 'solid shapes', 'solid shape', 'solid figures', 'three dimensional shapes', 'cuboid', 'cuboids', 'cylinder', 'cylinders', 'cone', 'cones', 'sphere', 'spheres', 'pyramid', 'pyramids', 'prism', 'prisms', 'cube', 'cubes', 'faces edges', 'edges vertices', 'ghanabh', 'belan', 'shanku', 'thos aakar', 'thos akriti', 'thos aakriti', 'ठोस आकार', 'ठोस आकृतियाँ', 'बेलन', 'गोला', 'உருளையின்', 'கோளம்', 'சிலிண்டர்'],
  stems: ['घनाभ', 'शंकु', 'त्रिविमीय', 'আয়তঘন', 'ঘনক', 'ত্রিমাত্রিক', 'শঙ্কু', 'கனசதுர', 'கனச்செவ்வக', 'முப்பரிமாண', 'கூம்பு', 'దీర్ఘఘన', 'శంఖువు', 'త్రిమితీయ', 'इष्टिकाचिती', 'वृत्तचिती', 'त्रिमितीय', 'शंकू', 'લંબઘન', 'નળાકાર', 'શંકુ', 'ત્રિપરિમાણ', 'ಆಯತಘನ', 'ಶಂಕು', 'ಘನಾಕೃತಿ', 'ത്രിമാന', 'വൃത്തസ്തംഭ', 'വൃത്തസ്തൂപിക', 'ਘਣਾਵ', 'ਵੇਲਣ', 'ਸ਼ੰਕੂ', 'ଆୟତଘନ', 'ଶଙ୍କୁ', 'ତ୍ରିମାତ୍ରିକ'],
  not: ['egypt', 'misr', 'giza', 'food', 'population', 'light', 'prakash', 'rainbow', 'spectrum', 'dispersion', 'lpg', 'engine', 'ice', 'rubik', 'influence', 'maslow', 'मिस्र', 'ਮਿਸਰ', 'মিশর', 'எகிப்த'],
  name: 'Thos aakaar (3D shapes)', ask: 'Ghan aur ghanabh mein kya farak hai?', file: '/models/solids.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  parts: [
    { id: 'cube', name: 'Ghan (cube)', en: 'cube', nodes: ['cube'] },
    { id: 'cuboid', name: 'Ghanabh (cuboid)', en: 'cuboid', nodes: ['cuboid'] },
    { id: 'prism', name: 'Tribhuj prism', en: 'triangular prism', nodes: ['prism'] },
    { id: 'pyramid', name: 'Pyramid', en: 'square pyramid', nodes: ['pyramid'] },
    { id: 'sphere', name: 'Gola (sphere)', en: 'sphere', nodes: ['sphere'] },
    { id: 'cylinder', name: 'Belan (cylinder)', en: 'cylinder', nodes: ['cylinder'] },
    { id: 'cone', name: 'Shanku (cone)', en: 'cone', nodes: ['cone'] },
  ],
  names: {
    hi: ['घन', 'घनाभ', 'त्रिभुजाकार प्रिज्म', 'पिरामिड', 'गोला', 'बेलन', 'शंकु'],
    bn: ['ঘনক', 'আয়তঘন', 'ত্রিভুজাকার প্রিজম', 'পিরামিড', 'গোলক', 'বেলন', 'শঙ্কু'],
    ta: ['கனசதுரம்', 'கனச்செவ்வகம்', 'முக்கோணப் பட்டகம்', 'பிரமிடு', 'கோளம்', 'உருளை', 'கூம்பு'],
    te: ['ఘనం', 'దీర్ఘఘనం', 'త్రిభుజాకార పట్టకం', 'పిరమిడ్', 'గోళం', 'స్థూపం', 'శంఖువు'],
    mr: ['घन', 'इष्टिकाचिती', 'त्रिकोणी चिती', 'पिरॅमिड', 'गोल', 'वृत्तचिती', 'शंकू'],
    gu: ['સમઘન', 'લંબઘન', 'ત્રિકોણીય પ્રિઝમ', 'પિરામિડ', 'ગોળો', 'નળાકાર', 'શંકુ'],
    kn: ['ಘನ', 'ಆಯತಘನ', 'ತ್ರಿಕೋನ ಪಟ್ಟಕ', 'ಪಿರಮಿಡ್', 'ಗೋಳ', 'ಸಿಲಿಂಡರ್', 'ಶಂಕು'],
    ml: ['ക്യൂബ്', 'ചതുരക്കട്ട', 'ത്രികോണ സ്തംഭം', 'സമചതുര സ്തൂപിക', 'ഗോളം', 'വൃത്തസ്തംഭം', 'വൃത്തസ്തൂപിക'],
    pa: ['ਘਣ', 'ਘਣਾਵ', 'ਤਿਕੋਣੀ ਪ੍ਰਿਜ਼ਮ', 'ਪਿਰਾਮਿਡ', 'ਗੋਲਾ', 'ਵੇਲਣ', 'ਸ਼ੰਕੂ'],
    od: ['ଘନ', 'ଆୟତଘନ', 'ତ୍ରିଭୁଜାକାର ପ୍ରିଜିମ', 'ପିରାମିଡ', 'ଗୋଲକ', 'ସିଲିଣ୍ଡର', 'ଶଙ୍କୁ'],
  },
  knobs: [...TURNS, ZOOM],
  facts: 'Seven solid shapes: cube, cuboid, triangular prism and square pyramid in the top row, sphere, cylinder and cone below. The dark lines are edges, the dots on them are corners (vertices). Faces, edges, corners: cube 6, 12, 8 (all faces are equal squares). Cuboid 6, 12, 8 (faces are rectangles, opposite ones equal; a brick). Triangular prism 5, 9, 6 (two triangles and three rectangles; a tent). Square pyramid 5, 8, 5 (one square and four triangles). For these four, faces minus edges plus corners is always 2 (Euler). Sphere: one curved surface, no edge, no corner (a ball). Cylinder: two flat circles and one curved surface, two round edges, no corner (a tin). Cone: one flat circle and one curved surface, one round edge, one tip (an ice cream cone). Volumes: cube a x a x a; cuboid length x width x height; prism area of its base x height; pyramid one third of base x height; cylinder pi x r x r x height; cone one third of that; sphere four thirds x pi x r x r x r. Surfaces: cube 6 x a x a; cuboid 2 x (lw + wh + hl); cylinder 2 x pi x r x (r + h); cone pi x r x (r + slant height); sphere 4 x pi x r x r. A cone holds exactly one third of a cylinder with the same base and height. Drawn here with their own sizes, so never compare volumes by looking. To show the back, turn the model: turn=90 or 180, and tilt to see the bottom. It cannot be unfolded into a net, filled or measured.',
  tries: ['Cube ke kitne kone hote hain?', 'Cone aur cylinder mein kya farak hai?', 'Pyramid ko neeche se dikhao', 'Gole mein kitne kinare hain?'],
};
