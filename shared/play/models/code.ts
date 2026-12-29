import { KIND, MOMENT, MOVE, SPEED, TURNS, ZOOM, type Body, type Clip, type Kind } from '../card.ts';

const KINDS: Kind[] = [
  { id: 'steps', en: 'steps in a row: start, forward, forward, turn right, forward, forward, and the robot is at the star', nodes: ['steps'], parts: ['start', 'forward', 'turn', 'robot', 'goal', 'screen'] },
  { id: 'loop', en: 'a loop: forward, forward, turn right, all of it 4 times, so the robot goes round a square and collects 4 gems', nodes: ['loop'], parts: ['start', 'loop', 'forward', 'turn', 'robot', 'screen'] },
  { id: 'choice', en: 'if and else: is there a rock ahead? yes, turn right; else, go forward; again and again until the star', nodes: ['choice'], parts: ['start', 'if', 'forward', 'turn', 'loop', 'rock', 'robot', 'goal', 'screen'] },
  { id: 'bug', en: 'a bug: one block turns the wrong way, the robot ends in the pond; the block is changed and the program works', nodes: ['bug_kind'], parts: ['start', 'forward', 'bug', 'robot', 'goal', 'screen'] },
];
const CLIPS: Clip[] = [{ id: 'run', file: 'Run', en: 'the program of the chosen kind runs: the block that is running now shines yellow, and the robot does just that one step' }];

export const CODE: Body = {
  id: 'code', near: 1, inside: [], view: [0.06, 0.75, 1],
  words: ['code', 'codes', 'coding', 'programming', 'computer program', 'program likhna', 'write program', 'app banana', 'loop', 'loops', 'bug', 'bugs', 'debug', 'debugging', 'if else', 'algorithm', 'कोड', 'लूप', 'बग', 'কোড', 'লুপ', 'বাগ', 'கோட்', 'லூப்', 'லூப்னா', 'பக்னா', 'பக்', 'కోడ్', 'లూప్', 'బగ్', 'કોડ', 'લૂપ', 'બગ', 'ಕೋಡ್', 'ಲೂಪ್', 'ಬಗ್', 'കോഡ്', 'ലൂപ്പ്', 'ബഗ്', 'ਕੋਡ', 'ਲੂਪ', 'ਬੱਗ', 'କୋଡ୍', 'ଲୁପ୍', 'ବଗ୍'],
  stems: ['कोडिंग', 'प्रोग्रामिंग', 'কোডিং', 'প্রোগ্রামিং', 'கோடிங்', 'கோடிங', 'நிரலாக்க', 'కోడింగ్', 'ప్రోగ్రామింగ్', 'કોડિંગ', 'પ્રોગ્રામિંગ', 'ಕೋಡಿಂಗ್', 'ಪ್ರೋಗ್ರಾಮಿಂಗ್', 'കോഡിംഗ്', 'കോഡിങ്', 'പ്രോഗ്രാമിങ്', 'ਕੋਡਿੰਗ', 'ਪ੍ਰੋਗਰਾਮਿੰਗ', 'କୋଡିଂ', 'ପ୍ରୋଗ୍ରାମିଂ'],
  not: ['pin', 'qr', 'bar', 'barcode', 'dress', 'morse', 'genetic', 'dna', 'rna', 'zip', 'postal', 'area', 'country', 'secret', 'colour', 'color', 'penal', 'civil', 'ifsc', 'otp', 'bed', 'insect', 'keeda', 'lady', 'hula', 'henle', 'circuit', 'magnet', 'पिन', 'क्यूआर', 'बार', 'जेनेटिक', 'आनुवंशिक', 'পিন', 'ಪಿನ್', 'பின்', 'పిన్', 'પિન', 'പിൻ', 'ਪਿੰਨ', 'ପିନ୍'],
  name: 'Code (robot aur command)', ask: 'Code likhne par app kaise chalta hai?', file: '/models/code.glb',
  credit: 'Samjhao', source: 'https://github.com/shubhamsd4/samjhao', licence: 'our own model',
  kinds: KINDS, clips: CLIPS,
  parts: [
    { id: 'start', name: 'Shuru karne wala block', en: 'start block', nodes: ['start_steps', 'start_loop', 'start_choice', 'start_bug'] },
    { id: 'forward', name: 'Aage badho', en: 'go forward', nodes: ['forward_steps0', 'forward_steps1', 'forward_steps3', 'forward_steps4', 'forward_loop0', 'forward_loop1', 'forward_choice', 'forward_bug0', 'forward_bug1', 'forward_bug3', 'forward_bug4'] },
    { id: 'turn', name: 'Daayein mudo', en: 'turn right', nodes: ['turn_steps2', 'turn_loop2', 'turn_choice'] },
    { id: 'loop', name: 'Loop (baar baar)', en: 'loop (again and again)', nodes: ['loop_block', 'loop_choice'] },
    { id: 'if', name: 'Agar (sawaal)', en: 'if (the question)', nodes: ['if_block', 'yes_chip', 'no_chip'] },
    { id: 'bug', name: 'Bug (galat block)', en: 'bug (the wrong block)', nodes: ['turn_wrong'] },
    { id: 'rock', name: 'Patthar', en: 'rock', nodes: ['rocks_choice'] },
    { id: 'robot', name: 'Robot', en: 'robot', nodes: ['robot_steps', 'robot_loop', 'robot_choice', 'robot_bug'] },
    { id: 'goal', name: 'Manzil (taara)', en: 'goal (the star)', nodes: ['goal_steps', 'goal_choice', 'goal_bug'] },
    { id: 'screen', name: 'App ki screen', en: "the app's screen", nodes: ['screen_steps', 'screen_loop', 'screen_choice', 'screen_bug'] },
  ],
  names: {
    hi: ['शुरू करने वाला ब्लॉक', 'आगे बढ़ो', 'दाएँ मुड़ो', 'लूप (बार-बार)', 'अगर (सवाल)', 'बग (गलत ब्लॉक)', 'पत्थर', 'रोबोट', 'मंज़िल (तारा)', 'ऐप की स्क्रीन'],
    bn: ['শুরু করার ব্লক', 'সামনে যাও', 'ডানে ঘোরো', 'লুপ (বারবার)', 'যদি (প্রশ্ন)', 'বাগ (ভুল ব্লক)', 'পাথর', 'রোবট', 'গন্তব্য (তারা)', 'অ্যাপের স্ক্রিন'],
    ta: ['தொடங்கும் கட்டை', 'முன்னே போ', 'வலப்பக்கம் திரும்பு', 'லூப் (திரும்பத் திரும்ப)', 'என்றால் (கேள்வி)', 'பக் (தவறான கட்டை)', 'பாறை', 'ரோபோ', 'இலக்கு (நட்சத்திரம்)', 'ஆப் திரை'],
    te: ['మొదలుపెట్టే బ్లాక్', 'ముందుకు వెళ్ళు', 'కుడివైపు తిరుగు', 'లూప్ (మళ్ళీ మళ్ళీ)', 'అయితే (ప్రశ్న)', 'బగ్ (తప్పు బ్లాక్)', 'రాయి', 'రోబో', 'గమ్యం (నక్షత్రం)', 'యాప్ స్క్రీన్'],
    mr: ['सुरू करणारा ब्लॉक', 'पुढे जा', 'उजवीकडे वळा', 'लूप (पुन्हा पुन्हा)', 'जर (प्रश्न)', 'बग (चुकीचा ब्लॉक)', 'दगड', 'रोबोट', 'शेवटचं ठिकाण (तारा)', 'ॲपची स्क्रीन'],
    gu: ['શરૂ કરતો બ્લોક', 'આગળ વધો', 'જમણે વળો', 'લૂપ (વારંવાર)', 'જો (સવાલ)', 'બગ (ખોટો બ્લોક)', 'પથ્થર', 'રોબોટ', 'મંઝિલ (તારો)', 'ઍપની સ્ક્રીન'],
    kn: ['ಶುರು ಮಾಡುವ ಬ್ಲಾಕ್', 'ಮುಂದೆ ಹೋಗು', 'ಬಲಕ್ಕೆ ತಿರುಗು', 'ಲೂಪ್ (ಮತ್ತೆ ಮತ್ತೆ)', 'ಆದರೆ (ಪ್ರಶ್ನೆ)', 'ಬಗ್ (ತಪ್ಪು ಬ್ಲಾಕ್)', 'ಕಲ್ಲು', 'ರೋಬೋಟ್', 'ಗುರಿ (ನಕ್ಷತ್ರ)', 'ಆ್ಯಪ್ ಪರದೆ'],
    ml: ['തുടങ്ങുന്ന ബ്ലോക്ക്', 'മുന്നോട്ട് പോകൂ', 'വലത്തോട്ട് തിരിയൂ', 'ലൂപ്പ് (വീണ്ടും വീണ്ടും)', 'എങ്കിൽ (ചോദ്യം)', 'ബഗ് (തെറ്റായ ബ്ലോക്ക്)', 'പാറ', 'റോബോട്ട്', 'ലക്ഷ്യം (നക്ഷത്രം)', 'ആപ്പിന്റെ സ്ക്രീൻ'],
    pa: ['ਸ਼ੁਰੂ ਕਰਨ ਵਾਲਾ ਬਲਾਕ', 'ਅੱਗੇ ਵਧੋ', 'ਸੱਜੇ ਮੁੜੋ', 'ਲੂਪ (ਵਾਰ-ਵਾਰ)', 'ਜੇ (ਸਵਾਲ)', 'ਬੱਗ (ਗਲਤ ਬਲਾਕ)', 'ਪੱਥਰ', 'ਰੋਬੋਟ', 'ਮੰਜ਼ਿਲ (ਤਾਰਾ)', 'ਐਪ ਦੀ ਸਕਰੀਨ'],
    od: ['ଆରମ୍ଭ କରିବା ବ୍ଲକ୍', 'ଆଗକୁ ଯାଅ', 'ଡାହାଣକୁ ବୁଲ', 'ଲୁପ୍ (ବାରମ୍ବାର)', 'ଯଦି (ପ୍ରଶ୍ନ)', 'ବଗ୍ (ଭୁଲ ବ୍ଲକ୍)', 'ପଥର', 'ରୋବଟ୍', 'ଲକ୍ଷ୍ୟ (ତାରା)', 'ଆପ୍‌ର ସ୍କ୍ରିନ୍'],
  },
  knobs: [KIND(KINDS), MOVE(CLIPS), SPEED, MOMENT, ...TURNS, ZOOM],
  facts: 'Code is a list of commands. On the left stands the program, a stack of blocks that is read from top to bottom. On the right is a tablet with a small game, the app: a robot on squares. One block makes one step happen, never more: the block that runs now has a yellow light round it and comes forward, and the robot does just that. The robot knows nothing by itself and does exactly what the blocks say, also when that is wrong. Blue ↑ is one square forward, the way the arrow on its head points; purple is a quarter turn to its right, on the spot. Blue dots stay where it has been. The movement run works in every kind and shows that kind: set kind and move=run together, because another kind starts standing still. The run takes 18 seconds, then begins again. To stop at one step, speed=0 and moment. kind=steps: green start block 10, forward 22, forward 33, turn right 45, forward 57, forward 68, star jumps 80. kind=loop: the teal block holds three commands and goes back to the first one, ↻ 4 times; a lamp on it lights for every round. Four lines instead of twelve. The rounds begin at moment 8, 29, 51 and 73. kind=choice: the pink block asks: is there a rock ahead? With ✓ (yes) the left way runs, turn right; with ✗ (no, else) the right way runs, go forward. Then ↻ sends it back to the question, until the star is reached. The question shines at moment 9, yes with the turn at moment 42, no with forward at moment 15. The same as text: until star: if rock ahead: turn right, else: go forward. In Python: while not at_star(): if rock_ahead(): turn_right() else: forward(). kind=bug: the third block turns left instead of right; the ladybird on it marks it for the learner, a real bug does not show itself. The robot goes the wrong way into the pond, moment 35; the block turns red, is taken out and a right turn is put in, moment 48 to 58; the program runs again and reaches the star, moment 95. Finding and mending such mistakes is debugging. The part bug is there at rest and until moment 48. Real programs are typed as text, in languages such as Python or JavaScript, and have thousands to millions of lines; the computer does the steps so fast, millions in a second, that they seem to happen at once. A tap on the screen can start such a list, as the green block does here. The model does not show how the code is turned into 0 and 1 (there is a model binary), nor variables, typing or a real app.',
  tries: ['Robot ko chalao', 'Loop dikhao', 'If-else kaise kaam karta hai?', 'Bug kya hota hai?'],
};
