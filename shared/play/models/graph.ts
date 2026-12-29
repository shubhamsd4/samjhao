import { KIND, MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip, type Kind } from '../card.ts';

const kind = (id: string, en: string, parts: string): Kind => ({ id, en, nodes: [id], parts: parts.split(' ') });
const ALL = ['line', 'curve', 'slopes', 'cricket'], KINDS = [
  kind('line', 'a straight line, y = 2x', 'line point drop steps xaxis yaxis grid'),
  kind('curve', 'a curve, y = x times x', 'line point drop steps xaxis yaxis grid'),
  kind('slopes', 'three lines: one rises, one is flat, one falls', 'rising flat falling point drop xaxis yaxis grid'),
  kind('cricket', 'a cricket run graph: overs along x, runs along y, two teams, wickets as dark red balls', 'teama teamb wickets point drop xaxis yaxis grid'),
];
const CLIPS: Clip[] = [{ id: 'trace', file: 'Trace', en: 'a golden ball runs along the line from left to right, in every kind; the orange rod drops to its x, the green rod goes across to its y' }];

export const GRAPH: Body = {
  id: 'graph', near: 1, glow: { line: 0.12, rising: 0.12, flat: 0.12, falling: 0.12, teama: 0.12, teamb: 0.12, point: 0.3, drop: 0.2, steps: 0.3, xaxis: 0.2, yaxis: 0.15, grid: 0.06, wickets: 0.2 }, inside: [], best: { point: { zoom: 135 } }, view: [0.2, 0.12, 1],
  words: ['graph', 'graphs', 'line graph', 'x axis', 'y axis', 'x y', 'x and y', 'axis graph', 'coordinates', 'coordinate geometry', 'cartesian', 'linear equation', 'slope', 'run rate graph', 'run graph', 'worm graph', 'distance time', 'velocity time', 'aalekh', 'आलेख', 'ग्राफ़', 'ग्राफ', 'આલેખ', 'ગ્રાફ'],
  stems: ['ग्राफ़', 'ग्राफ', 'আলেখ', 'গ্রাফ', 'வரைபடத்துல ஒரு கோடு', 'ரன் வரைபட', 'గ్రాఫ్', 'आलेखा', 'આલેખ', 'ಗ್ರಾಫ', 'ഗ്രാഫ', 'ਗ੍ਰਾਫ', 'ଗ୍ରାଫ'],
  not: ['graphics', 'design', 'ग्राफ़िक', 'ग्राफिक', 'গ্রাফিক', 'గ్రాఫిక్', 'ગ્રાફિક', 'ಗ್ರಾಫಿಕ್', 'ഗ്രാഫിക്', 'ਗ੍ਰਾਫਿਕ', 'ଗ୍ରାଫିକ୍', 'theory', 'bar', 'pie', 'slippery', 'hill'],
  name: 'Graph', ask: 'Graph par ek line kya batati hai?', file: '/models/graph.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  kinds: KINDS,
  parts: [
    { id: 'line', name: 'Graph ki line', en: 'the line of the graph', nodes: ['line_line', 'curve_line'] },
    { id: 'rising', name: 'Upar jaati line', en: 'rising line', nodes: ['slopes_rising'] },
    { id: 'flat', name: 'Seedhi leti line', en: 'flat line', nodes: ['slopes_flat'] },
    { id: 'falling', name: 'Neeche aati line', en: 'falling line', nodes: ['slopes_falling'] },
    { id: 'teama', name: 'Pehli team', en: 'first team', nodes: ['cricket_teama'] },
    { id: 'teamb', name: 'Doosri team', en: 'second team', nodes: ['cricket_teamb'] },
    { id: 'wickets', name: 'Wicket', en: 'wickets', nodes: ['cricket_wickets'] },
    { id: 'point', name: 'Bindu (point)', en: 'point on the line', nodes: ALL.map((k) => `${k}_point`) },
    { id: 'drop', name: 'x aur y tak ki rekha', en: 'the two rods from the point to the axes', nodes: ALL.map((k) => `${k}_drop`) },
    { id: 'steps', name: 'Seedhiyan (steps)', en: 'steps: how much y grows for each step of x', nodes: ['line_steps', 'curve_steps'] },
    { id: 'xaxis', name: 'x axis', en: 'x axis, lying', nodes: ALL.map((k) => `${k}_xaxis`) },
    { id: 'yaxis', name: 'y axis', en: 'y axis, standing', nodes: ALL.map((k) => `${k}_yaxis`) },
    { id: 'grid', name: 'Khaane (grid)', en: 'grid', nodes: ALL.map((k) => `${k}_grid`) },
  ],
  names: {
    hi: ['ग्राफ़ की रेखा', 'ऊपर जाती रेखा', 'सपाट रेखा', 'नीचे आती रेखा', 'पहली टीम', 'दूसरी टीम', 'विकेट', 'बिंदु', 'अक्षों तक की रेखाएँ', 'सीढ़ियाँ', 'लेटा हुआ अक्ष', 'खड़ा अक्ष', 'खाने'],
    bn: ['গ্রাফের রেখা', 'উপরে ওঠা রেখা', 'সমান রেখা', 'নিচে নামা রেখা', 'প্রথম দল', 'দ্বিতীয় দল', 'উইকেট', 'বিন্দু', 'অক্ষ পর্যন্ত রেখা', 'সিঁড়ির ধাপ', 'শোয়ানো অক্ষ', 'খাড়া অক্ষ', 'ছক'],
    ta: ['வரைபடக் கோடு', 'ஏறும் கோடு', 'சமமான கோடு', 'இறங்கும் கோடு', 'முதல் அணி', 'இரண்டாவது அணி', 'விக்கெட்டுகள்', 'புள்ளி', 'அச்சுக்குச் செல்லும் கோடுகள்', 'படிகள்', 'கிடை அச்சு', 'செங்குத்து அச்சு', 'கட்டங்கள்'],
    te: ['గ్రాఫ్ గీత', 'పైకి వెళ్ళే గీత', 'సమంగా ఉన్న గీత', 'కిందికి వచ్చే గీత', 'మొదటి జట్టు', 'రెండో జట్టు', 'వికెట్లు', 'బిందువు', 'అక్షాలకు చేరే గీతలు', 'మెట్లు', 'అడ్డ అక్షం', 'నిలువు అక్షం', 'గళ్ళు'],
    mr: ['आलेखाची रेषा', 'वर जाणारी रेषा', 'सपाट रेषा', 'खाली येणारी रेषा', 'पहिला संघ', 'दुसरा संघ', 'विकेट', 'बिंदू', 'अक्षांपर्यंतच्या रेषा', 'पायऱ्या', 'आडवा अक्ष', 'उभा अक्ष', 'चौकटी'],
    gu: ['આલેખની રેખા', 'ઉપર જતી રેખા', 'સપાટ રેખા', 'નીચે આવતી રેખા', 'પહેલી ટીમ', 'બીજી ટીમ', 'વિકેટ', 'બિંદુ', 'અક્ષ સુધીની રેખાઓ', 'પગથિયાં', 'આડી અક્ષ', 'ઊભી અક્ષ', 'ખાનાં'],
    kn: ['ಗ್ರಾಫ್ ಗೆರೆ', 'ಮೇಲೇರುವ ಗೆರೆ', 'ಸಮತಟ್ಟಾದ ಗೆರೆ', 'ಕೆಳಗಿಳಿಯುವ ಗೆರೆ', 'ಮೊದಲ ತಂಡ', 'ಎರಡನೇ ತಂಡ', 'ವಿಕೆಟ್‌ಗಳು', 'ಬಿಂದು', 'ಅಕ್ಷಗಳಿಗೆ ಹೋಗುವ ಗೆರೆಗಳು', 'ಮೆಟ್ಟಿಲುಗಳು', 'ಅಡ್ಡ ಅಕ್ಷ', 'ಲಂಬ ಅಕ್ಷ', 'ಚೌಕಗಳು'],
    ml: ['ഗ്രാഫിലെ വര', 'ഉയരുന്ന വര', 'നിരപ്പായ വര', 'താഴുന്ന വര', 'ഒന്നാം ടീം', 'രണ്ടാം ടീം', 'വിക്കറ്റുകൾ', 'ബിന്ദു', 'അക്ഷങ്ങളിലേക്കുള്ള വരകൾ', 'പടികൾ', 'തിരശ്ചീന അക്ഷം', 'ലംബ അക്ഷം', 'കള്ളികൾ'],
    pa: ['ਗ੍ਰਾਫ਼ ਦੀ ਰੇਖਾ', 'ਉੱਪਰ ਜਾਂਦੀ ਰੇਖਾ', 'ਪੱਧਰੀ ਰੇਖਾ', 'ਹੇਠਾਂ ਆਉਂਦੀ ਰੇਖਾ', 'ਪਹਿਲੀ ਟੀਮ', 'ਦੂਜੀ ਟੀਮ', 'ਵਿਕਟਾਂ', 'ਬਿੰਦੂ', 'ਧੁਰਿਆਂ ਤੱਕ ਰੇਖਾਵਾਂ', 'ਪੌੜੀਆਂ', 'ਲੇਟਵਾਂ ਧੁਰਾ', 'ਖੜ੍ਹਵਾਂ ਧੁਰਾ', 'ਖਾਨੇ'],
    od: ['ଗ୍ରାଫର ରେଖା', 'ଉପରକୁ ଯାଉଥିବା ରେଖା', 'ସମତଳ ରେଖା', 'ତଳକୁ ଆସୁଥିବା ରେଖା', 'ପ୍ରଥମ ଦଳ', 'ଦ୍ୱିତୀୟ ଦଳ', 'ୱିକେଟ', 'ବିନ୍ଦୁ', 'ଅକ୍ଷ ପର୍ଯ୍ୟନ୍ତ ରେଖା', 'ପାହାଚ', 'ଶୋଇଥିବା ଅକ୍ଷ', 'ଠିଆ ଅକ୍ଷ', 'ଘର'],
  },
  clips: CLIPS, knobs: [KIND(KINDS), MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'A graph shows how one thing changes when another changes. The lying orange axis is x: what we choose or what simply goes on, such as time. The standing green axis is y: what comes out, such as distance. Every point has two numbers: go down the orange rod to read x, go across along the green rod to read y. A line shows all the pairs at once: rising means y grows, flat means y stays, falling means y gets less; steeper means faster. kind=line: y = 2x. At rest the ball is at x = 3, y = 6. The golden steps show why it is straight: each step of 1 in x adds the same 2 to y. Example: a cycle that goes 2 km in each 10 minutes; one pen for 2 rupees. kind=curve: y = x times x, the area of a square with side x: 1, 4, 9, 16, 25. At rest the ball is at x = 3, y = 9. The steps grow, 1, 3, 5, 7, 9, so the line bends upward: when the steps are not alike, the line is not straight. kind=slopes: the blue line rises (y = 2x), the violet line is flat (y = 6, for example a bus that stands still), the red line falls (y = 8 − 1.5x, for example a tank that runs empty). Where the blue and violet lines cross, at x = 3, both have the same y, 6. kind=cricket: x is overs, 0 to 20, y is runs in all, 0 to 200. A run line never falls, because runs are only added. Steep: many runs in that over; nearly flat: few runs, good bowling. Each dark red ball is a wicket that fell in that over. First team, blue: 65 runs after 10 overs, 184 after 20. Second team, red: 106 after 10 overs, so 41 ahead at that point, but then wickets fall, its line gets flat, the blue line crosses it in the 17th over, and it ends at 161: the first team wins by 23 runs. The higher line at an over is the team that had more runs at that over. The two innings are made up, not a real match. move=trace: the ball runs along; watch both rods. NOT shown: negative numbers and the other three quarters of the plane, bar charts, pie charts, and names or units on the axes, because the model has no words: always say what x and y stand for.',
  tries: ['x aur y kya hain?', 'Line seedhi kab hoti hai?', 'Cricket ka run graph dikhao', 'Curve kaise banta hai?'],
};
