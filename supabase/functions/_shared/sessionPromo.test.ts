import { describe, expect, it } from 'vitest';
import { applySessionPromo, findSessionPromo } from './sessionPromo';

describe('session promo', () => {
  const codes = [
    { code: 'TEN', discount_percentage: 10 },
    { code: 'SESSION99', discount_percentage: 90, final_price: 99 },
  ];

  it('fixed final price makes 999 cost 99', () => {
    const promo = findSessionPromo(codes, 'session99')!;
    expect(applySessionPromo(999, promo)).toEqual({ discountAmount: 900, finalAmount: 99 });
  });

  it('percent codes still work', () => {
    expect(applySessionPromo(999, findSessionPromo(codes, 'TEN')!).finalAmount).toBe(900);
  });

  it('final price never raises the price', () => {
    expect(applySessionPromo(50, findSessionPromo(codes, 'SESSION99')!).finalAmount).toBe(5);
  });
});
