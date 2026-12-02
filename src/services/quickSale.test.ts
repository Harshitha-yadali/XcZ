import { describe, expect, it } from 'vitest';
import { findPaymentAddOn, isQuickSaleOn, QUICK_SALE_ADDON_IDS } from '../../supabase/functions/_shared/paymentCatalog';

describe('Quick Scan one-week sale', () => {
  it('prices every sale pack at half its regular pack (rounded), same credits', () => {
    for (const id of QUICK_SALE_ADDON_IDS) {
      const sale = findPaymentAddOn(id)!;
      const regular = findPaymentAddOn(id.replace(/_sale$/, ''))!;
      expect(sale.quantity).toBe(regular.quantity);
      expect(Math.abs(sale.price - regular.price / 2)).toBeLessThanOrEqual(1);
    }
  });

  it('runs until 9 Dec 2026 23:59:59 IST and not a second later', () => {
    expect(isQuickSaleOn(new Date('2026-12-09T23:59:59+05:30'))).toBe(true);
    expect(isQuickSaleOn(new Date('2026-12-10T00:00:00+05:30'))).toBe(false);
  });

  it('sells the first-time Smart offer as one Smart credit for 19', () => {
    expect(findPaymentAddOn('jd_optimization_smart_first')).toMatchObject({ price: 19, quantity: 1, optimizationTier: 'smart' });
  });
});
