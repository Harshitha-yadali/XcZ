import { describe, expect, it } from 'vitest';
import { salesFacts, type SalesNumbers } from './salesCrew';

const empty: SalesNumbers = {
  products: [], buyers: 0, repeat_buyers: 0, lost_people: 0, lost_value_inr: 0, reminders_sent: 0, reminders_won: 0, coupons: {},
};

describe('salesFacts', () => {
  it('lists products with conversion and the day before', () => {
    const now: SalesNumbers = {
      ...empty,
      products: [{ product: 'lite_check', orders: 10, paid: 4, revenue_inr: 36 }, { product: 'webinar', orders: 2, paid: 0, revenue_inr: 0 }],
      buyers: 4, repeat_buyers: 1, lost_people: 6, lost_value_inr: 54, reminders_sent: 5, reminders_won: 2, coupons: { NEW10: 1 },
    };
    const prev: SalesNumbers = { ...empty, products: [{ product: 'lite_check', orders: 8, paid: 2, revenue_inr: 18 }] };
    const t = salesFacts('2026-12-07', now, prev);
    expect(t).toContain('lite_check: 4 paid of 10 checkouts (40%), ₹36 (before: 2 of 8, ₹18)');
    expect(t).toContain('webinar: 0 paid of 2 checkouts (0%), ₹0 (before: none)');
    expect(t).toContain('6 people opened checkout');
    expect(t).toContain('5 sent, 2 of those people paid');
    expect(t).toContain('NEW10 1');
  });

  it('says so when nothing happened', () => {
    const t = salesFacts('2026-12-07', empty, empty);
    expect(t).toContain('no checkouts');
    expect(t).toContain('Coupons used on paid orders: none.');
  });
});
