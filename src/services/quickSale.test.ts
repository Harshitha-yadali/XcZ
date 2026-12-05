import { describe, expect, it } from 'vitest';
import { findPaymentAddOn, isQuickSaleOn, QUICK_SALE_ADDON_IDS } from '../../supabase/functions/_shared/paymentCatalog';

// Lowest sale price per resume we accept: above the AI cost once the Anthropic credits run out.
const FLOOR_PER_RESUME: Record<string, number> = { quick: 5, smart: 20, deep: 40 };

describe('Placement Season Sale', () => {
  it('prices Quick sale packs at half their regular pack (rounded), same credits', () => {
    for (const id of QUICK_SALE_ADDON_IDS.filter(id => id.includes('_quick_'))) {
      const sale = findPaymentAddOn(id)!;
      const regular = findPaymentAddOn(id.replace(/_sale$/, ''))!;
      expect(sale.quantity).toBe(regular.quantity);
      expect(Math.abs(sale.price - regular.price / 2)).toBeLessThanOrEqual(1);
    }
  });

  it('sells every sale pack below its regular pack, same credits, and above cost per resume', () => {
    for (const id of QUICK_SALE_ADDON_IDS) {
      const sale = findPaymentAddOn(id)!;
      const regular = findPaymentAddOn(id.replace(/_sale$/, ''))!;
      expect(sale.quantity).toBe(regular.quantity);
      expect(sale.optimizationTier).toBe(regular.optimizationTier);
      expect(sale.price).toBeLessThan(regular.price);
      expect(sale.price / sale.quantity).toBeGreaterThanOrEqual(FLOOR_PER_RESUME[sale.optimizationTier!]);
    }
  });

  it('has Smart and Deep 5 / 10 packs on sale', () => {
    for (const id of ['smart_5', 'smart_10', 'deep_5', 'deep_10']) {
      expect(QUICK_SALE_ADDON_IDS).toContain(`jd_optimization_${id}_sale`);
    }
  });

  it('runs until 11 Dec 2026 23:59:59 IST and not a second later', () => {
    expect(isQuickSaleOn(new Date('2026-12-11T23:59:59+05:30'))).toBe(true);
    expect(isQuickSaleOn(new Date('2026-12-12T00:00:00+05:30'))).toBe(false);
  });

  it('no longer sells the removed first-time Smart offer', () => {
    expect(findPaymentAddOn('jd_optimization_smart_first')).toBeUndefined();
  });
});
