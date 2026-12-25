import { expect, it } from 'vitest';
import { revealsAnswer, worksOut } from '../server/tutor.ts';
it('a hint about a sum does not do the sum', () => {
  const o = ['1,50,000 km', '3,00,000 km', '6,00,000 km'];
  expect(worksOut('Usko 2 se divide kar de', o)).toBe(true); expect(worksOut('Socho ki light kitni slow hoti hai', o)).toBe(false); expect(worksOut('Do guna socho', ['Tez', 'Slow', 'Same'])).toBe(false);
});
it('pointing at the right option gives it away, naming all of them does not', () => {
  const o = ['Tips likhe', 'Slot check kare', 'Ek baar search kare'];
  expect(revealsAnswer('Socho ki B wala option match karta hai ya nahi', o, 1)).toBe(true); expect(revealsAnswer('A, B ya C option chuno', o, 1)).toBe(false);
});
it('everyday words do not count as giving it away', () => {
  const o = ['Slow hogi, par seedhi jayegi', 'Slow hogi aur mud bhi jayegi', 'Speed wahi rahegi, isliye seedhi jayegi'];
  expect(revealsAnswer('Trolley smooth floor par tez chalti hai', o, 0)).toBe(false); expect(revealsAnswer('Woh mud bhi jayegi', o, 1)).toBe(true);
});
