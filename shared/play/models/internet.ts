import { MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip } from '../card.ts';

const CLIPS: Clip[] = [
  { id: 'message', file: 'Message', en: 'a message goes from the left phone to the right one: in three packets by Wi-Fi to the router, through the cable under the sea, through a server, to the mobile tower and the other phone' },
  { id: 'website', file: 'Website', en: 'the left phone opens a website: one small green question goes to the server, and the page comes back in four coloured packets, not in order, and is put together on the screen' },
  { id: 'wifi', file: 'Wifi', en: 'Wi-Fi: waves spread from the router, and data goes through the air both ways between phone and router' },
  { id: 'cable', file: 'Cable', en: 'the cable under the sea: light runs through it both ways without a break' },
];

export const INTERNET: Body = {
  id: 'internet', near: 0.5, inside: [], best: { waves: { move: 3 } }, view: [0.1, 0.36, 1], glow: { packets: 0.5, phone: 0.75, friend: 0.75 },
  words: ['internet', 'wifi', 'wi fi', 'router', 'website', 'websites', 'data centre', 'data center', 'undersea cable', 'sea cable', 'cables sea', 'submarine cable', 'optical fibre', 'optical fiber', 'samundar cable', 'message travel', 'message second', 'message door', 'whatsapp message', 'वेबसाइट', 'वाईफ़ाई', 'वाई फ़ाई', 'वाईफाई', 'वाई फाई', 'राउटर'],
  stems: ['इंटरनेट', 'इन्टरनेट', 'আন্তর্জাল', 'ইন্টারনেট', 'இன்டர்நெட்', 'இணையம்', 'இணையத்த', 'வைஃபை', 'வைஃப', 'ఇంటర్నెట్', 'ఇంటర్‌నెట్', 'అంతర్జాల', 'వైఫై', 'आंतरजाल', 'वायफाय', 'वाय फाय', 'ઇન્ટરનેટ', 'ઈન્ટરનેટ', 'વાઇફાઇ', 'વાઇ ફાઇ', 'ಇಂಟರ್ನೆಟ್', 'ಅಂತರ್ಜಾಲ', 'ವೈಫೈ', 'ವೈ ಫೈ', 'ഇന്റർനെറ്റ', 'ഇൻ്റർനെറ്റ', 'വൈഫൈ', 'വൈ ഫൈ', 'ਇੰਟਰਨੈੱਟ', 'ਇੰਟਰਨੈਟ', 'ਵਾਈਫਾਈ', 'ਵਾਈ ਫਾਈ', 'ଇଣ୍ଟରନେଟ', 'ୱାଇଫାଇ', 'ୱାଇ ଫାଇ', 'ওয়াইফাই', 'ওয়াই ফাই',
    'वेबसाइट', 'ওয়েবসাইট', 'வெப்சைட்', 'இணையதள', 'వెబ్‌సైట్', 'వెబ్సైట్', 'વેબસાઇટ', 'ವೆಬ್‌ಸೈಟ್', 'ವೆಬ್ಸೈಟ್', 'വെബ്സൈറ്റ', 'വെബ്‌സൈറ്റ', 'ਵੈੱਬਸਾਈਟ', 'ୱେବସାଇଟ',
    'मैसेज सेकंड', 'মেসেজ সেকেন্ড', 'மெசேஜ் நொடி', 'మెసేజ్ సెకను', 'मेसेज सेकंद', 'મેસેજ સેકન્ડ', 'ಮೆಸೇಜ್ ಸೆಕೆಂಡ', 'മെസേജ് സെക്കൻഡ', 'ਮੈਸੇਜ ਸਕਿੰਟ', 'ମେସେଜ୍ ସେକେଣ୍ଡ'],
  not: ['nerve', 'brain', 'dimaag', 'dimag', 'दिमाग', 'मस्तिष्क', 'cyber', 'addiction'],
  name: 'Internet', ask: 'Message ek second mein itni door kaise pahunchta hai?', file: '/models/internet.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  clips: CLIPS,
  parts: [
    { id: 'phone', name: 'Aapka phone', en: 'your phone', nodes: ['phone_a'] },
    { id: 'router', name: 'Wi-Fi router', en: 'Wi-Fi router', nodes: ['router'] },
    { id: 'waves', name: 'Radio tarangein (waves)', en: 'radio waves', nodes: ['waves'] },
    { id: 'landcable', name: 'Zameen ke neeche cable', en: 'cable in the ground', nodes: ['landcable'] },
    { id: 'seacable', name: 'Samundar ke neeche cable', en: 'cable under the sea', nodes: ['seacable'] },
    { id: 'datacentre', name: 'Data centre', en: 'data centre', nodes: ['datacentre'] },
    { id: 'server', name: 'Server', en: 'server', nodes: ['server'] },
    { id: 'tower', name: 'Mobile tower', en: 'mobile tower', nodes: ['tower'] },
    { id: 'friend', name: 'Dost ka phone', en: "your friend's phone", nodes: ['phone_b'] },
    { id: 'packets', name: 'Data ke packet', en: 'packets of data', nodes: ['packets'] },
    { id: 'sea', name: 'Samundar', en: 'sea', nodes: ['sea'] },
  ],
  names: {
    hi: ['आपका फ़ोन', 'वाई-फ़ाई राउटर', 'रेडियो तरंगें', 'ज़मीन के नीचे केबल', 'समुद्र के नीचे केबल', 'डेटा सेंटर', 'सर्वर', 'मोबाइल टावर', 'दोस्त का फ़ोन', 'डेटा के पैकेट', 'समुद्र'],
    bn: ['তোমার ফোন', 'ওয়াই-ফাই রাউটার', 'রেডিও তরঙ্গ', 'মাটির নিচের কেবল', 'সমুদ্রের নিচের কেবল', 'ডেটা সেন্টার', 'সার্ভার', 'মোবাইল টাওয়ার', 'বন্ধুর ফোন', 'ডেটার প্যাকেট', 'সমুদ্র'],
    ta: ['உங்கள் போன்', 'வைஃபை ரூட்டர்', 'ரேடியோ அலைகள்', 'நிலத்தடி கேபிள்', 'கடலடி கேபிள்', 'டேட்டா சென்டர்', 'சர்வர்', 'மொபைல் டவர்', 'நண்பரின் போன்', 'டேட்டா பாக்கெட்டுகள்', 'கடல்'],
    te: ['మీ ఫోన్', 'వైఫై రౌటర్', 'రేడియో తరంగాలు', 'భూమి కింద కేబుల్', 'సముద్రం కింద కేబుల్', 'డేటా సెంటర్', 'సర్వర్', 'మొబైల్ టవర్', 'స్నేహితుడి ఫోన్', 'డేటా ప్యాకెట్లు', 'సముద్రం'],
    mr: ['तुमचा फोन', 'वाय-फाय राउटर', 'रेडिओ लहरी', 'जमिनीखालची केबल', 'समुद्राखालची केबल', 'डेटा सेंटर', 'सर्व्हर', 'मोबाइल टॉवर', 'मित्राचा फोन', 'डेटाची पाकिटे', 'समुद्र'],
    gu: ['તમારો ફોન', 'વાઇ-ફાઇ રાઉટર', 'રેડિયો તરંગો', 'જમીન નીચેનો કેબલ', 'દરિયા નીચેનો કેબલ', 'ડેટા સેન્ટર', 'સર્વર', 'મોબાઇલ ટાવર', 'મિત્રનો ફોન', 'ડેટાના પેકેટ', 'દરિયો'],
    kn: ['ನಿಮ್ಮ ಫೋನ್', 'ವೈ-ಫೈ ರೂಟರ್', 'ರೇಡಿಯೋ ಅಲೆಗಳು', 'ನೆಲದಡಿಯ ಕೇಬಲ್', 'ಸಮುದ್ರದಡಿಯ ಕೇಬಲ್', 'ಡೇಟಾ ಸೆಂಟರ್', 'ಸರ್ವರ್', 'ಮೊಬೈಲ್ ಟವರ್', 'ಗೆಳೆಯರ ಫೋನ್', 'ಡೇಟಾ ಪ್ಯಾಕೆಟ್‌ಗಳು', 'ಸಮುದ್ರ'],
    ml: ['നിങ്ങളുടെ ഫോൺ', 'വൈഫൈ റൂട്ടർ', 'റേഡിയോ തരംഗങ്ങൾ', 'മണ്ണിനടിയിലെ കേബിൾ', 'കടലിനടിയിലെ കേബിൾ', 'ഡാറ്റാ സെന്റർ', 'സെർവർ', 'മൊബൈൽ ടവർ', 'കൂട്ടുകാരുടെ ഫോൺ', 'ഡാറ്റാ പാക്കറ്റുകൾ', 'കടൽ'],
    pa: ['ਤੁਹਾਡਾ ਫ਼ੋਨ', 'ਵਾਈ-ਫਾਈ ਰਾਊਟਰ', 'ਰੇਡੀਓ ਤਰੰਗਾਂ', 'ਜ਼ਮੀਨ ਹੇਠਲੀ ਕੇਬਲ', 'ਸਮੁੰਦਰ ਹੇਠਲੀ ਕੇਬਲ', 'ਡਾਟਾ ਸੈਂਟਰ', 'ਸਰਵਰ', 'ਮੋਬਾਈਲ ਟਾਵਰ', 'ਦੋਸਤ ਦਾ ਫ਼ੋਨ', 'ਡਾਟਾ ਦੇ ਪੈਕਟ', 'ਸਮੁੰਦਰ'],
    od: ['ଆପଣଙ୍କ ଫୋନ', 'ୱାଇ-ଫାଇ ରାଉଟର', 'ରେଡିଓ ତରଙ୍ଗ', 'ମାଟି ତଳ କେବୁଲ', 'ସମୁଦ୍ର ତଳ କେବୁଲ', 'ଡାଟା ସେଣ୍ଟର', 'ସର୍ଭର', 'ମୋବାଇଲ ଟାୱାର', 'ସାଙ୍ଗର ଫୋନ', 'ଡାଟା ପ୍ୟାକେଟ', 'ସମୁଦ୍ର'],
  },
  knobs: [MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'Two lands with the sea between them, cut open at the front so that the cable can be followed. From left to right: your phone, a Wi-Fi router, the cable in the ground, the cable on the sea bed, a data centre with its servers (one is pink), a mobile tower and the phone of a friend. At rest the lights in the sea cable stand still. move=message: the phone breaks the message into small packets (yellow). They go by radio waves to the router, then as light through the cable under the sea to a server of the messaging app, which lights up and passes them on, through a cable to the mobile tower, by radio to the other phone, and there they are put together again and the message appears. It is so quick because light runs through glass fibre at about 200,000 km in a second: from India to America and back takes about a quarter of a second. move=website: a website is kept on a server, a computer that is always on, in a data centre. One small question goes out (green), the server answers with the page in four packets, each with its own colour; they may arrive in another order, and the phone puts each in its right place. The server keeps its copy: it sends copies, the site does not move. move=wifi: Wi-Fi is only the last few metres, radio waves between phone and router instead of a wire. The waves cannot be seen in real life. Wi-Fi is not the internet itself: without a cable behind the router there is Wi-Fi but no internet. move=cable: nearly all data between continents, well over nine tenths, goes through cables on the sea bed, not through satellites, because a cable carries far more and the way is shorter. The light runs both ways at the same time. The dark rings are repeaters, which make the light strong again about every 60 to 100 km. The real cable is about as thick as a garden hose, with glass fibres as thin as a hair inside. Nothing here has its true size: the sea is thousands of kilometres wide, light is far too fast to be seen, and a real message is one of millions in the same cable. In real life there are many more routers on the way and more than one path, and big websites keep copies in many countries, also in India. The model shows no satellite, no computer or laptop, and nothing about viruses or safety.',
  tries: ['Dost ko message bhejo', 'Website kahan rakhi hoti hai?', 'Wi-Fi kya karta hai?', 'Samundar ke neeche cable kyun hai?'],
};
