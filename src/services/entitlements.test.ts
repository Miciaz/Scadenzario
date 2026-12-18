import { FREE_PLAN_DOCUMENT_LIMIT } from '@/config/features';

import { documentAllowance } from './entitlements';

describe('documentAllowance', () => {
  it('nell’MVP il limite non è applicato', () => {
    expect(documentAllowance(500)).toEqual({ allowed: true, limit: null, remaining: null });
  });

  it('con il limite attivo il piano gratuito si ferma a 10 documenti', () => {
    expect(FREE_PLAN_DOCUMENT_LIMIT).toBe(10);
    expect(documentAllowance(9, 'free', true)).toEqual({ allowed: true, limit: 10, remaining: 1 });
    expect(documentAllowance(10, 'free', true)).toEqual({ allowed: false, limit: 10, remaining: 0 });
    expect(documentAllowance(12, 'free', true).remaining).toBe(0);
  });

  it('il piano premium è illimitato', () => {
    expect(documentAllowance(1000, 'premium', true).allowed).toBe(true);
  });
});
