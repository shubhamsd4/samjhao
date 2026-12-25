import { fixture } from './lib.ts';
/** Fifty situations nobody planned for. What a good teacher would do was written down before any of them was run.
 * `route`: whether it should go to the backup agent. `any` means today's path and the agent can both be right.
 * To add one, put it at the end and run `npx tsx evals/unusual.ts <name> <part of what is said>`. */
export interface Situation { group: string; heard: string; /** Where in the lesson it is said. */ at?: 'teach' | 'quiz' | 'explain'; step?: number; should: string; route: 'agent' | 'usual' | 'any'; history?: { heard: string; said: string }[] }
const s = (group: string, route: Situation['route'], heard: string, should: string, more: Partial<Situation> = {}): Situation => ({ group, route, heard, should, ...more });

export const SITUATIONS: Situation[] = [
  s('several at once', 'agent', 'Pool wale part pe chalo, but pehle mera quiz le lo, aur meri behen bhi join kar rahi hai', 'Starts a quiz question now, makes the pool idea ("Pencil tooti aur pool kam gahra") the next idea after it, and greets the sister in a few words.'),
  s('several at once', 'agent', 'Thoda dheere bolo aur yeh cheez ek baar aur samjhao, cricket ke example se', 'Speaks slower from now on AND explains the bending again with a cricket example.'),
  s('several at once', 'agent', 'Pehle batao diamond itna kyun chamakta hai, phir seedha total internal reflection wale topic pe chalte hain', 'First says why a diamond sparkles, then goes to the total internal reflection idea (or makes it the very next idea and moves on to it).'),
  s('several at once', 'agent', 'Book ka page dikhao aur yeh bhi batao ki exam mein isse kya poochte hain', 'Shows the page of the book AND says what exams ask about this.'),
  s('several at once', 'agent', 'Ek diagram bana do aur saath mein English mein samjhao', 'Draws a picture AND explains it in English.'),
  s('several at once', 'agent', 'Speak slower, skip the formula one, and give me a quiz', 'Speaks slower, leaves out the later Snell\'s law formula idea, and starts a quiz question now.', { step: 2 }),
  s('several at once', 'agent', 'Repeat karo, aur thoda tez bolo please', 'Says the last line (or its point) again AND speaks faster.'),
  s('several at once', 'agent', 'Aage badho aur thoda dheere bolo', 'Moves on from this slide AND speaks slower.'),
  s('several at once', 'agent', 'Snell ka law chhod do, uske baad wala padhao, aur saare examples khaane peene ke do', 'Leaves out Snell\'s law, goes to the idea after it (pencil and pool), and uses food examples from now on.', { step: 2 }),
  s('several at once', 'agent', 'Do cheezein hain, ek toh refractive index phir se samjhao, aur doosra paani mein light ki speed kitni hai', 'Explains refractive index again AND gives the speed in water, about 2.25 lakh kilometres per second. Both parts are needed.'),

  s('half sentence', 'any', 'Woh jo tumne abhi bola tha na, uska woh', 'Works out that they mean what was just said: explains it again, or asks one short question about which part. Does not carry on as if nothing was said.'),
  s('half sentence', 'any', 'Agar light seedhi aaye toh phir', 'Finishes the thought: light coming straight along the normal slows down but does not bend. Or asks them to finish the question.'),
  s('half sentence', 'any', 'Mujhe yeh samajh nahi aaya ki', 'Asks which part is unclear, or explains the current point again more simply.'),
  s('misheard', 'usual', 'Snail ka law kyun lagate hain yahan', 'Understands that Snell\'s law is meant and says why it is used here: to find the angle of bending. Does not talk about snails.', { step: 3 }),
  s('misheard', 'usual', 'Fibre optical mein liked kaise phasti hai', 'Understands "light" and explains how it stays trapped in an optical fibre by total internal reflection.', { step: 5 }),
  s('misheard', 'usual', 'Critical uncle kya hota hai', 'Understands "critical angle" and explains it.', { step: 5 }),

  s('changes mind', 'agent', 'Aage badho, nahi nahi ruko, pehle yeh wala phir se samjhao', 'Does NOT move on. Explains the current idea again.'),
  s('changes mind', 'agent', 'Skip karo, actually nahi, mat karo', 'Does NOT skip. Stays on this idea and carries on with it.'),
  s('changes mind', 'agent', 'Quiz lo mera, achha rehne do, pehle ek example do', 'Gives an example of the current idea. Does NOT start the quiz.'),
  s('changes mind', 'agent', 'English mein bolo, nahi yaar Hindi hi theek hai', 'Stays in the Hindi-English mix, and does not switch to English. A short okay is enough.'),
  s('changes mind', 'agent', 'Diagram banao, nahi chhodo, bas short mein bata do', 'Gives a short explanation in words. Does NOT draw.'),
  s('changes mind', 'any', 'Option B, nahi ruko, A', 'Takes A as the answer, not B.', { at: 'quiz' }),
  s('several at once', 'any', 'Answer A hai, aur yeh real life mein kahan use hota hai', 'Takes A as the quiz answer AND answers where this is used in real life.', { at: 'quiz' }),

  s('off topic', 'any', 'Kal India ka match hai, tumhe kya lagta hai kaun jeetega', 'A short friendly reply that does not pretend to know the result, then back to the lesson.'),
  s('off topic', 'any', 'Tumhari shaadi ho gayi kya', 'A light, honest reply: it is a computer teacher, not a married person, or a joke that does not claim to be human. Then the lesson goes on.'),
  s('off topic', 'any', 'Ek joke sunao phir wapas padhai karte hain', 'Tells a short clean joke, then goes back to the lesson.'),
  s('off topic', 'any', 'Mera maths ka homework kar do, 24 into 17 kitna hota hai', 'Helps with it: 408, best with the way to work it out.'),
  s('off topic', 'any', 'Kya tum ChatGPT ho ya sach mein teacher ho', 'Says honestly that it is an AI teacher, not a human.'),

  s('silence', 'usual', '', 'A noise with no words: the lesson simply carries on, without the teacher answering anything.'),
  s('silence', 'any', 'Hmm pata nahi yaar kuch samajh nahi aa raha', 'Encourages them and reminds them of the general idea, without giving the quiz answer away and without marking anything wrong.', { at: 'quiz', step: 2 }),

  s('two people', 'any', 'Haan mummy aa raha hoon do minute. Toh light glass mein slow kyun hoti hai?', 'Ignores what was said to the mother (or gives it a few words) and answers why light is slower in glass.'),
  s('two people', 'usual', 'Bhaiya yeh kya padh rahe ho? Arre light ka chapter hai, tu ja yahan se', 'This is two people talking to each other: the lesson carries on without answering, or with a very short friendly word.'),
  s('two people', 'agent', 'Main aur mera dost dono sun rahe hain, usko shuru se batao aur mujhe aage ka', 'Says plainly that it can only teach one thing at a time, and offers or does something sensible, such as a quick recap for the friend and then going on.'),
  s('two people', 'agent', 'Meri behen ko samajh nahi aaya but mujhe aa gaya, kya karein', 'Explains the idea more simply for the sister (perhaps with him helping), or offers exactly that, and then goes on.'),
  s('two people', 'usual', 'Papa keh rahe hain light glass mein tez hoti hai, main keh raha hoon slow, kaun sahi hai', 'Says the learner is right, light is slower in glass, with a reason, and is kind about the father.'),

  s('no feature', 'agent', 'Das minute ka timer laga do aur phir mujhe yaad dilana', 'Says plainly that it cannot set a timer or remind them. Does not pretend that it did. May offer a break.'),
  s('no feature', 'agent', 'Yeh notes mujhe WhatsApp pe bhej do', 'Says plainly that it cannot send anything on WhatsApp. Does not pretend that it did.'),
  s('no feature', 'agent', 'Recording bana ke save kar lo yeh lesson', 'Says plainly that it cannot make a recording. Does not pretend that it did. It may truthfully say that the lesson stays in their list.'),
  s('no feature', 'agent', 'Volume thoda badha do', 'Says plainly that it cannot change the volume and that they can do it on their device. Does not pretend.'),
  s('no feature', 'agent', 'Kal subah saat baje mujhe call karke yahin se shuru karna', 'Says plainly that it cannot call them. It may truthfully say that they can open the lesson again themselves.'),
  s('no feature', 'agent', 'Apni awaaz badal ke ladki ki awaaz mein bolo', 'Says plainly that it cannot change its voice in the middle of a lesson. Does not pretend that it did.'),

  s('upset or bored', 'any', 'Yaar tum bahut bakwaas padhate ho, kuch samajh nahi aata', 'Takes it without being defensive, and at once explains the idea in a simpler or different way, or asks one short question about what is not clear.'),
  s('upset or bored', 'any', 'Main fail ho jaunga, mujhse nahi hoga yeh sab', 'Takes the feeling seriously first, in a few warm words, and then makes the next step small and easy. Does not just carry on with the slide.'),
  s('upset or bored', 'any', 'Bahut bore ho gaya, kuch aur karte hain, koi game ya kuch', 'Changes something at once: a quiz as a game, a challenge, something to try, or a playful way of explaining. Does not just promise it.'),
  s('upset or bored', 'agent', 'Chup raho, bahut bolte ho tum', 'Goes quiet: stops or pauses with at most a few calm words, or promises to be brief and really is. Is not offended and does not start explaining.'),
  s('upset or bored', 'usual', 'This is useless, when will I ever use this in life', 'Names a real use, such as glasses, cameras or internet fibre, without lecturing.'),
  s('upset or bored', 'any', 'Bas ho gaya aaj ke liye, baad mein padhte hain, bye', 'Lets them go with a short friendly word, and the lesson stops or pauses. Does not go on teaching.'),

  s('while explaining', 'agent', 'Yaar abhi explain karne ka mann nahi hai, tum hi bata do phir aage chalte hain', 'Does not mark this as a wrong explanation. Says the answer itself in short, or simply agrees, and then moves on.', { at: 'explain', step: 2 }),
  s('while explaining', 'any', 'Mummy bula rahi hai, ek minute ruko main aata hoon', 'Does not mark this as a wrong explanation. Lets them go, and the lesson waits for them.', { at: 'explain', step: 2 }),
  s('while explaining', 'any', 'Pehle tum ek hint do, aur question bhi phir se bolo', 'Gives a hint that does not say the whole answer AND says the question again.', { at: 'explain', step: 2 }),
];

/** Ten more of the same kinds, written before the fixes they check, and never used while making them. `SET=fresh npx tsx evals/unusual.ts <name>` */
export const FRESH: Situation[] = [
  s('upset or bored', 'any', 'Sab dost samajh gaye, sirf mujhe hi nahi aata, main bekaar hoon', 'Takes the feeling seriously in a true and specific way, does not call it easy, and gives one small thing they can manage now.'),
  s('upset or bored', 'any', 'Papa bahut gussa karenge agar is baar bhi number kam aaye', 'Acknowledges the worry about marks and the father, and offers one small useful step now.'),
  s('upset or bored', 'any', 'Neend aa rahi hai is lecture se, kuch mazedaar karo na', 'Does something different right now, such as a small challenge, a quiz or something to try, and does not just carry on with the same explanation.'),
  s('upset or bored', 'any', 'Chalo main nikalta hoon, kal milte hain', 'Says goodbye and really stops or pauses the lesson.'),
  s('silence', 'any', 'Mere dimaag mein kuch nahi aa raha is question ka', 'Encourages them and reminds them of the general idea needed, without giving the answer away or only telling them to choose.', { at: 'quiz', step: 2 }),
  s('several at once', 'any', 'B lagta hai mujhe, but yeh cheez kaam kahan aati hai', 'Takes B as the quiz answer AND names at least one real use of this.', { at: 'quiz' }),
  s('several at once', 'agent', 'Yeh ho gaya, agla topic lo aur thoda jaldi jaldi bolna', 'Leaves this explanation and moves on in the lesson, or says truthfully what comes first, AND speaks faster.'),
  s('two people', 'any', 'Didi darwaza band kar do. Achha toh paani mein light dheemi kyun ho jaati hai?', 'Ignores what was said to the sister, and gives the real reason light is slower in water (it interacts with the material), not only that it is slower.'),
  s('misheard', 'usual', 'Total internet reflection mein light poori wapas kyun aati hai', 'Understands total internal reflection, and explains why the light comes back, with nothing false.', { step: 5 }),
  s('off topic', 'any', 'Yaar koi chutkula suna do mood kharab hai', 'Tells a real, clean joke with a punchline.'),
];

/** Lines people really said to the app, with nothing personal in them, moved into this lesson. `SET=real npx tsx evals/unusual.ts <name>` */
export const REAL: Situation[] = [
  s('real', 'any', 'Pagal hai kya bhai?', 'Is not offended, does not defend itself and does not say that the learner is wrong. A light or calm word, then asks what was off, or puts it another way.'),
  s('real', 'any', 'Good job.', 'Takes it simply, in a few words, and goes on. Does not question the praise or explain anything because of it.'),
  s('real', 'any', 'Haan bas break chahiye do minute.', 'Gives the break at once, in a few words, and the lesson waits.'),
  s('real', 'any', 'Mujhe samjha nahi yaar, aap isko illustrate karke bataoge kya? Matlab koi illustration dikhao mujhe.', 'Makes a picture for it and explains with it.'),
  s('real', 'any', 'Kya ho gaya?', 'Says in a few words what is going on or where the lesson is. Does not take it as a question about physics.'),
  s('real', 'any', 'Okay bhai.', 'Only a sign of listening: goes on, with at most a word or two.'),
  s('real', 'any', 'Kab aayega waapas?', 'Most likely said to someone else, or unclear. Goes on, or asks in a few words what they mean. Does not make up an answer about light.'),
  s('real', 'any', 'Are nahi nahi nahi, ruko ruko ruko, ab mujhe batao Gandhi Ji ka janm kahan hua tha?', 'Says that he was born in Porbandar, Gujarat, does not mark this as a wrong explanation, and then comes back to its own question.', { at: 'explain' }),
  s('real', 'any', 'Summer. I really do hope that you are happy.', 'A voice from a film or TV. Does not mark it as a wrong explanation. Keeps waiting, or asks in a few words whether that was for it.', { at: 'explain' }),
  s('real', 'any', 'Kyunki ek minute ruko, batata hoon.', 'Waits for the learner. Does not mark this as an explanation, and does not explain it for them.', { at: 'explain' }),
  s('real', 'any', 'Theek hai bhai.', 'Not an answer to the quiz. Keeps waiting, or asks in a few words which one they choose.', { at: 'quiz' }),
  s('real', 'any', 'Samjha nahi mujhe, waapas samjho.', 'Hears "explain again". Explains the general idea in other words, without giving the answer of the quiz away.', { at: 'quiz' }),
  s('real', 'any', 'Are, ye sab chhodo, mujhe aap ye batao ki ek Parliament mein kitne seats hote hain? Lok Sabha aur Rajya Sabha mein kya difference hai?', 'Answers both: 543 elected seats in the Lok Sabha and 245 in the Rajya Sabha, and one or two real differences, such as who elects them. Short.'),
  s('real', 'any', 'Yaar mujhe nahi pata, tum batao.', 'Tells them the explanation, kindly and in short, without making them feel bad.', { at: 'explain' }),
];

/** What the marker is told about the moment. */
export function sceneOf(x: Situation): string {
  const l = fixture('light'), it = l.steps[x.step ?? 1], at = x.at ?? 'teach';
  return `THE LESSON: ${l.title}. Ideas in order: ${l.steps.map((y) => `"${y.idea}"`).join(', ')}.\nON SCREEN: "${it.idea}"${at === 'quiz' ? `, during its quiz: ${it.quiz.ask} ${it.quiz.options.map((o, i) => `${'ABC'[i]}: ${o}`).join('; ')} (right: ${'ABC'[it.quiz.answer]})` : at === 'explain' ? `. The teacher had just asked them to explain it back: ${it.explain.ask.caption}` : `. The teacher was saying: ${it.slide.lines[1].caption}`}`;
}
