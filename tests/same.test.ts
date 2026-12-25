import { expect, it } from 'vitest';
import { sameWords } from '../shared/same.ts';
it('the live words and the final transcript are the same sentence, in any script', () => {
  for (const [a, b] of [['डायमंड में लाइट कितनी स्लो हो जाती है', 'Diamond mein light kitni slow ho jaati hai?'], ['रिफ्रैक्टिव इंडेक्स का मतलब क्या होता है', 'Refractive index ka matlab kya hota hai?'], ['मुझे क्रिकेट के एग्जांपल से समझाओ', 'Mujhe cricket ke examples se samjhao.'], ['फोटोसिंथेसिस क्या होता है', 'Photosynthesis kya hota hai?'], ['What is refraction', 'What is refraction?'], ['லைட் ஏன் வளைகிறது', 'லைட் ஏன் வளைகிறது?']]) expect(sameWords(a, b), b).toBe(true);
});
it('but not when more was said, something else, or a "not" was missed', () => {
  for (const [a, b] of [['डायमंड में लाइट कितनी स्लो हो', 'Diamond mein light kitni slow ho jaati hai?'], ['लाइट मुड़ती है', 'Light nahi mudti hai'], ['मुझे समझ आया', 'Mujhe samajh nahi aaya'], ['ग्लास में स्पीड', 'Paani mein speed'], ['इसका मतलब', 'Iska matlab aur ek example do'], ['', 'Haan']]) expect(sameWords(a, b), b).toBe(false);
});
