import { expect, it } from 'vitest';
import { native, roman } from '../shared/roman.ts';

it.each([
  ['Glass में जाने पर ray normal की तरफ मुड़ती है।', 'Glass mein jaane par ray normal ki taraf mudti hai.'],
  ['अगर ray बिल्कुल सीधे आती है, तो वो slow होती है पर bend नहीं होती।', 'Agar ray bilkul seedhe aati hai, toh woh slow hoti hai par bend nahi hoti.'],
  ['मान लो तुमने 1000 रुपये उधार लिए, यही principal है।', 'Maan lo tumne 1000 rupaye udhaar liye, yahi principal hai.'],
  ['पानी वाले हिस्से से आई light बाहर निकलती है।', 'Paani wale hisse se aayi light bahar nikalti hai.'],
  ['Refractive index बस इतना बताता है', 'Refractive index bas itna batata hai'],
  ['क्योंकि ज़्यादा light अंदर रहती है', 'Kyunki zyada light andar rehti hai'],
  ['इसलिए direction नहीं बदलती', 'Isliye direction nahi badalti'],
  ['Normal text stays.', 'Normal text stays.'],
])('%s', (a, b) => expect(roman(a)).toBe(b));

it.each([
  ['Agar ray seedhi normal पर आए, तो वह bend नहीं करेगी।', 'अगर ray सीधी normal पर आए, तो वह bend नहीं करेगी।'],
  ['Is wajah से light बाहर नहीं आती।', 'इस वजह से light बाहर नहीं आती।'],
  ['अगर index बढ़ता है, to sine घटेगा।', 'अगर index बढ़ता है, तो sine घटेगा।'],
  ['The main point is speed.', 'The main point is speed.'],
  ['यह main reason है।', 'यह main reason है।'],
])('%s for the voice', (a, b) => expect(native(a)).toBe(b));
