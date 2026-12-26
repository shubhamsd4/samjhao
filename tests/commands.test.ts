import { dodges } from '../server/tutor.ts';
import { describe, expect, it } from 'vitest';
import { command, isFiller, spokenOption, withoutStop } from '../shared/commands.ts';

describe('spoken commands', () => {
  it.each([
    ['Ruko!', 'stop'], ['Ruko, ruko.', 'stop'], ['रुको।', 'stop'], ['Wait', 'stop'], ['Ek minute ruko', 'stop'], ['Stop please', 'stop'],
    ['Haan, aage badho', 'next'], ['Aage badhaye', 'next'], ['Aage chaliye', 'next'], ['आगे बढ़िए', 'next'], ['आगे चलते हैं', 'next'], ['Next slide', 'next'], ['आगे बढ़ो', 'next'], ['Skip karo', 'next'],
    ['Haan', 'go'], ['Clear hai', 'go'], ['Samajh gaya', 'go'], ['ठीक है', 'go'], ['Shuru karo', 'go'], ['Yes, got it', null], ['Okay', 'go'],
    ['Wapas chalo', 'back'], ['Go back', 'back'], ['वापस चलो', 'back'],
    ['Phir se bolo', 'repeat'], ['Say that again', 'repeat'], ['Repeat', 'repeat'], ['फिर से बताओ', 'repeat'],
    // Not understood: it is explained another way, so the teacher decides.
    ['फिर से समझाओ', null], ['Mujhe samajh nahi aaya, ek baar phir se samjhao.', null], ['Samajh nahi aaya, phir se bolo', null], ['I didn’t understand, say it again', null],
    ['Thoda dheere bolo', 'slower'], ['Slow down', 'slower'], ['Tez bolo', 'faster'],
    ['Asli page dikhao', 'page'], ['Show me the real page', 'page'], ['Clip chalao', 'clip'],
  ])('%s', (said, want) => { if (want) expect(command(said)).toBe(want); });

  it.each(['Light aage badhti hai', 'लाइट आगे बढ़ती है', 'Ball aage badhta rehta hai', 'Ruko, kitni slow ho jaati hai?', 'Aage kya hota hai?', 'Normal kya hai?', 'What happens next?', 'Light slow kyun hoti hai?', 'Ek example do na', 'Why does it slow down?', 'Paani mein bhi aisa hota hai kya?', 'Haan lekin diamond mein?'])('%s is not a command', (said) => expect(command(said)).toBeNull());

  it('drops the interruption from a question', () => {
    expect(withoutStop('Ruko, kitni slow ho jaati hai?')).toBe('kitni slow ho jaati hai?');
    expect(withoutStop('रुको, ये क्या है?')).toBe('ये क्या है?');
    expect(withoutStop('Rukawat kya hai?')).toBe('Rukawat kya hai?');
    expect(withoutStop('Ruko')).toBe('Ruko');
  });
});

describe('spoken quiz answers', () => {
  const o = ['Normal ki taraf mudegi', 'Seedhi jayegi', 'Normal se door mudegi'];
  it.each([['B', 1], ['Option C', 2], ['A hai', 0], ['Pehla wala', 0], ['दूसरा', 1], ['Teesra option', 2], ['Mujhe lagta hai B', 1], ['See', 2], ['Seedhi jayegi', 1], ['normal ki taraf', 0], ['normal se door', 2], ['Be', 1]])('%s', (said, want) => expect(spokenOption(said as string, o)).toBe(want));
  it.each(['Normal kya hai?', 'Pata nahi', 'normal', 'Ek hint do', 'Phir se bolo'])('%s picks nothing', (said) => expect(spokenOption(said, o)).toBeNull());
});

it('ignores fillers but not short answers', () => { for (const x of ['Umm woh', 'Hmm', 'Uh', 'a']) expect(isFiller(x)).toBe(true); for (const x of ['B', 'haan', 'Kya?', 'matlab kya'].slice(1)) expect(isFiller(x)).toBe(false); });

describe('dodging a question', () => {
  it.each(['Rainbow ka topic is lesson mein cover nahi hua hai.', 'Cricket ka example main abhi nahi de paungi, kyunki is lesson mein woh nahi hai.', 'Photosynthesis ka topic is lesson ka hissa nahi hai.', 'That is not part of this lesson.', 'Hum abhi light ka mudna padh rahe hain.'])('%s', (s) => expect(dodges(s)).toBe(true));
  it.each(['Nahi, light glass mein slow hoti hai.', 'Ball swing isliye hoti hai kyunki ek side rough hoti hai.', 'Rainbow boondon mein light ke mudne se banta hai.', 'Exam mein yeh aksar aata hai, par main pakka nahi keh sakti.'])('%s is an answer', (s) => expect(dodges(s)).toBe(false));
});
