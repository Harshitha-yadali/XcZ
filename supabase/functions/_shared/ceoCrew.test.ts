import { describe, expect, it } from 'vitest';
import { checkOffer, DEFAULT_SALE_PAST, floorPrice, parseDecision } from './ceoCrew';
import { applyLiveOffer, findPaymentAddOn, isQuickSaleOn, QUICK_SALE_ADDON_IDS, SALE_END_LABEL } from './paymentCatalog';

const now = new Date('2026-12-15T05:00:00Z'); // Monday 10:30 IST
const ok = { name: 'Christmas Sale', start_date: '2026-12-19', end_date: '2026-12-25', prices: { jd_optimization_smart_10_sale: 299 } };

describe('checkOffer', () => {
  it('passes a fair offer after the rest week', () => {
    expect(checkOffer(ok, now, DEFAULT_SALE_PAST, 0)).toEqual([]);
  });

  it('blocks deep discounts, long runs, no rest week and junk', () => {
    expect(checkOffer({ ...ok, prices: { jd_optimization_smart_10_sale: 200 } }, now, DEFAULT_SALE_PAST, 0).join()).toMatch(/below the floor ₹235/);
    expect(checkOffer({ ...ok, end_date: '2026-12-27' }, now, DEFAULT_SALE_PAST, 0).join()).toMatch(/longer than 7 days/);
    expect(checkOffer({ ...ok, start_date: '2026-12-15' }, now, DEFAULT_SALE_PAST, 0).join()).toMatch(/regular prices/);
    expect(checkOffer({ ...ok, prices: { jd_optimization_smart_10: 1, x_sale: 1 } }, now, DEFAULT_SALE_PAST, 0)).toHaveLength(2);
    expect(checkOffer({ ...ok, prices: { jd_optimization_smart_10_sale: 469 } }, now, DEFAULT_SALE_PAST, 0).join()).toMatch(/not below/);
    expect(checkOffer({ ...ok, name: '<b>99% OFF!!!</b>' }, now, DEFAULT_SALE_PAST, 0).join()).toMatch(/name/);
  });

  it('keeps the price 3x above AI cost', () => {
    expect(floorPrice('jd_optimization_quick_10_sale', 0)).toBe(85); // half of ₹169
    expect(floorPrice('jd_optimization_quick_10_sale', 10)).toBe(300); // 10 resumes x ₹30
  });
});

describe('applyLiveOffer', () => {
  it('switches prices, packs and end date, and back', () => {
    applyLiveOffer({ name: 'Christmas Sale', ends_at: '2026-12-25T23:59:59+05:30', prices: { jd_optimization_smart_10_sale: 299 } });
    expect(findPaymentAddOn('jd_optimization_smart_10_sale')!.price).toBe(299);
    expect(QUICK_SALE_ADDON_IDS).toEqual(['jd_optimization_smart_10_sale']);
    expect(SALE_END_LABEL).toBe('25 Dec');
    expect(isQuickSaleOn(new Date('2026-12-26T00:00:00+05:30'))).toBe(false);
    applyLiveOffer(null);
    expect(findPaymentAddOn('jd_optimization_smart_10_sale')!.price).toBe(249);
    expect(QUICK_SALE_ADDON_IDS).toHaveLength(8);
    expect(SALE_END_LABEL).toBe('10 Dec');
  });
});

describe('parseDecision', () => {
  it('reads the last JSON block', () => {
    const d = parseDecision('Note text.\n```json\n{"offer": null}\n```');
    expect(d).toEqual({ note: 'Note text.', offer: null });
  });
});
