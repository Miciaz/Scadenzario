import { getExpiryInfo } from './status';

const today = '2026-12-18';

describe('getExpiryInfo', () => {
  it.each([
    [null, 'noExpiry', null],
    ['2026-12-17', 'expired', -1],
    ['2025-12-18', 'expired', -365],
    ['2026-12-18', 'expiring', 0], // scade oggi: ancora valido, ma in scadenza
    ['2026-12-19', 'expiring', 1],
    ['2027-01-17', 'expiring', 30], // limite della soglia incluso
    ['2027-01-18', 'valid', 31],
    ['2030-01-01', 'valid', 1110],
  ] as const)('%s → %s (%s)', (expiry, status, daysLeft) => {
    expect(getExpiryInfo(expiry, today, 30)).toEqual({ status, daysLeft });
  });

  it('rispetta una soglia personalizzata', () => {
    expect(getExpiryInfo('2027-01-01', today, 7).status).toBe('valid');
    expect(getExpiryInfo('2026-12-25', today, 7).status).toBe('expiring');
  });

  it('a cavallo di fine anno e di un anno bisestile', () => {
    expect(getExpiryInfo('2027-01-01', '2026-12-31', 30).daysLeft).toBe(1);
    expect(getExpiryInfo('2028-03-01', '2028-02-28', 30).daysLeft).toBe(2);
  });
});
