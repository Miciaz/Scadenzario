import { greetingKeyFor } from './greeting';

const at = (h: number, m = 0) => new Date(2026, 5, 15, h, m);

describe('greetingKeyFor', () => {
  it.each([
    [at(5), 'morning'],
    [at(11, 59), 'morning'],
    [at(12), 'afternoon'],
    [at(17, 59), 'afternoon'],
    [at(18), 'evening'],
    [at(0), 'evening'],
    [at(4, 59), 'evening'],
  ])('%s → %s', (date, expected) => {
    expect(greetingKeyFor(date)).toBe(expected);
  });
});
