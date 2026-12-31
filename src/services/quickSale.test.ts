import { posterPrices } from '../components/offers/OfferPoster';
import { describe, expect, it } from 'vitest';
import { applyLiveOffer, YEAR_END_STEPS, yearEndOffer, untilWords, SALE_NEXT_PRICES, findPaymentAddOn, isQuickSaleOn, offersAllowed, QUICK_SALE_ADDON_IDS, saleUsualPrice, singleSaleAddOn, packSaleOff } from '../../supabase/functions/_shared/paymentCatalog';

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

  it('ended 10 Dec 2026 23:59:59 IST; offers switch off after the Year-End Offer (31 Dec)', () => {
    expect(offersAllowed(new Date('2026-12-31T23:59:59+05:30'))).toBe(true);
    expect(offersAllowed(new Date('2027-01-01T00:00:00+05:30'))).toBe(false);
    expect(isQuickSaleOn(new Date('2026-12-10T23:59:59+05:30'))).toBe(true);
    expect(isQuickSaleOn(new Date('2026-12-11T00:00:00+05:30'))).toBe(false);
  });

  it('no longer sells the removed first-time Smart offer', () => {
    expect(findPaymentAddOn('jd_optimization_smart_first')).toBeUndefined();
  });
});

describe('Claude Sale (single resume)', () => {
  it('is off unless a live offer prices it', () => {
    expect(QUICK_SALE_ADDON_IDS).not.toContain('jd_optimization_smart_1_sale');
  });

  it('replaces the bulk packs and strikes the list price', () => {
    applyLiveOffer({ name: 'Claude Sale', ends_at: '2026-12-10T23:59:59+05:30', prices: { jd_optimization_smart_1_sale: 19, jd_optimization_deep_1_sale: 9 } });
    expect(QUICK_SALE_ADDON_IDS).toEqual(['jd_optimization_smart_1_sale', 'jd_optimization_deep_1_sale']);
    expect(findPaymentAddOn('jd_optimization_deep_1_sale')!.price).toBe(9);
    expect(saleUsualPrice(findPaymentAddOn('jd_optimization_smart_1_sale'))).toBe(99);
    expect(saleUsualPrice(findPaymentAddOn('jd_optimization_deep_1_sale'))).toBe(199);
    expect(saleUsualPrice(findPaymentAddOn('jd_optimization_smart_10_sale'))).toBe(990);
    expect(isQuickSaleOn(new Date('2026-12-11T00:00:00+05:30'))).toBe(false);
    applyLiveOffer({ name: 'Open', ends_at: '2099-01-01T00:00:00Z', prices: { jd_optimization_smart_1_sale: 19, jd_optimization_deep_1_sale: 9 } });
    expect(singleSaleAddOn('smart')?.price).toBe(19);
    expect(singleSaleAddOn('quick')).toBeNull();
    expect(singleSaleAddOn('smart', new Date('2099-01-02'))).toBeNull();
    expect(posterPrices()?.map((x) => [x.tier, x.was, x.now])).toEqual([['smart', 99, 19], ['deep', 199, 9]]);
    applyLiveOffer({ name: 'Half', ends_at: '2099-01-01T00:00:00Z', prices: { jd_optimization_deep_1_sale: 29 } });
    expect(posterPrices()).toEqual([{ tier: 'deep', was: 199, now: 29 }]);
    applyLiveOffer(null);
    expect(posterPrices()).toBeNull();
  });
});

describe('Year-End Offer (27-31 Dec 2026)', () => {
  // Measured AI cost per resume since 10 Dec: Smart about Rs 9, Deep about Rs 24, Quick about 0.
  const AI_COST: Record<string, number> = { quick: 0, smart: 9, deep: 24 };
  const at = (s: string) => Date.parse(`${s}+05:30`);
  const smart = (s: string) => yearEndOffer(at(s)).prices.jd_optimization_smart_1_sale;

  it('raises the price at midnight on 29 and 31 Dec', () => {
    expect([smart('2026-12-27T09:00:00'), smart('2026-12-28T23:59:59'), smart('2026-12-29T00:00:00'), smart('2026-12-30T23:59:59'), smart('2026-12-31T00:00:00')]).toEqual([19, 19, 29, 29, 39]);
    expect(untilWords(at('2026-12-28T23:59:59'), at('2026-12-27T09:00:00'))).toBe('tomorrow night');
    expect(untilWords(at('2026-12-28T23:59:59'), at('2026-12-28T00:10:00'))).toBe('tonight');
  });

  it('last day: packs are 80% off list, Quick 10 keeps its lower price, and it ends at midnight', () => {
    applyLiveOffer(yearEndOffer(at('2026-12-31T10:00:00')));
    for (const id of ['smart_5', 'smart_10', 'deep_5', 'deep_10', 'quick_25', 'quick_50']) {
      const item = findPaymentAddOn(`jd_optimization_${id}_sale`)!;
      expect(Math.round((1 - item.price / saleUsualPrice(item)) * 100)).toBe(80);
    }
    expect(findPaymentAddOn('jd_optimization_quick_10_sale')!.price).toBe(49);
    expect(packSaleOff(new Date('2026-12-31T23:59:59+05:30'))).toBe(80);
    expect(packSaleOff(new Date('2027-01-01T00:00:00+05:30'))).toBeNull();
    applyLiveOffer(YEAR_END_STEPS[1]);
    expect(packSaleOff(new Date('2026-12-30T10:00:00+05:30'))).toBeNull();
    applyLiveOffer(null);
  });

  it('every step goes up, stays below regular and above AI cost, with the 5-pack cheapest per resume', () => {
    YEAR_END_STEPS.forEach((step, i) => {
      applyLiveOffer(step);
      expect([...QUICK_SALE_ADDON_IDS].sort()).toEqual(Object.keys(step.prices).sort());
      expect(SALE_NEXT_PRICES).toEqual(YEAR_END_STEPS[i + 1]?.prices ?? null);
      for (const [id, price] of Object.entries(step.prices)) {
        const sale = findPaymentAddOn(id)!;
        const regular = findPaymentAddOn(id.replace(/(_1)?_sale$/, ''))!;
        expect(sale.price).toBe(price);
        expect(price).toBeLessThan(regular.price);
        expect(price / sale.quantity).toBeGreaterThan(AI_COST[sale.optimizationTier!]);
        const before = YEAR_END_STEPS[i - 1]?.prices[id];
        // The last day's packs are the one planned price drop.
        if (before && id !== 'jd_optimization_smart_5_sale') expect(price).toBeGreaterThan(YEAR_END_STEPS[i - 1].prices[id]);
      }
      expect(step.prices.jd_optimization_smart_5_sale / 5).toBeLessThan(step.prices.jd_optimization_smart_1_sale);
    });
    expect(isQuickSaleOn(new Date('2026-12-31T23:59:59+05:30'))).toBe(true);
    expect(isQuickSaleOn(new Date('2027-01-01T00:00:00+05:30'))).toBe(false);
    applyLiveOffer(null);
    expect(SALE_NEXT_PRICES).toBeNull();
  });
});

describe('Santa lucky gift', () => {
  it('sells each drawable prize as a one-resume item below its list price, matching the SQL prize keys', async () => {
    const { SANTA_GIFTS, SANTA_ADDON_IDS } = await import('../../supabase/functions/_shared/paymentCatalog');
    const { readFileSync } = await import('node:fs');
    const sql = readFileSync('supabase/migrations/20261218120000_santa_gifts.sql', 'utf8');
    expect(Object.keys(SANTA_GIFTS).sort()).toEqual(['deep_29', 'deep_39', 'quick_9', 'score_1']);
    for (const [key, gift] of Object.entries(SANTA_GIFTS)) {
      expect(sql).toContain(`'${key}'`);
      const item = findPaymentAddOn(gift.addOnId)!;
      expect(item.quantity).toBe(1);
      expect(item.price).toBeLessThan(gift.was);
    }
    expect(SANTA_ADDON_IDS).toHaveLength(4);
    expect(findPaymentAddOn('santa_deep_29')!.price).toBe(29);
    expect(findPaymentAddOn('santa_score_check')!.price).toBe(1);
  });
});
