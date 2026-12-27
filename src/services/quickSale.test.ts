import { posterPrices } from '../components/offers/OfferPoster';
import { describe, expect, it } from 'vitest';
import { applyLiveOffer, YEAR_END_OFFER, findPaymentAddOn, isQuickSaleOn, offersAllowed, QUICK_SALE_ADDON_IDS, saleUsualPrice, singleSaleAddOn } from '../../supabase/functions/_shared/paymentCatalog';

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
  it('sells its three items at the agreed prices, below regular and above cost', () => {
    applyLiveOffer(YEAR_END_OFFER);
    expect([...QUICK_SALE_ADDON_IDS].sort()).toEqual(Object.keys(YEAR_END_OFFER.prices).sort());
    for (const [id, price] of Object.entries(YEAR_END_OFFER.prices)) {
      const sale = findPaymentAddOn(id)!;
      const regular = findPaymentAddOn(id.replace(/(_1)?_sale$/, ''))!;
      expect(sale.price).toBe(price);
      expect(price).toBeLessThan(regular.price);
      expect(price / sale.quantity).toBeGreaterThanOrEqual(FLOOR_PER_RESUME[sale.optimizationTier!]);
    }
    expect(isQuickSaleOn(new Date('2026-12-31T23:59:59+05:30'))).toBe(true);
    expect(isQuickSaleOn(new Date('2027-01-01T00:00:00+05:30'))).toBe(false);
    expect(posterPrices()?.map((p) => p.tier)).toEqual(['smart', 'deep']);
    applyLiveOffer(null);
  });

  it('makes the 5-pack cheaper per resume than the single', () => {
    const p = YEAR_END_OFFER.prices;
    expect(p.jd_optimization_smart_5_sale / 5).toBeLessThan(p.jd_optimization_smart_1_sale);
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
