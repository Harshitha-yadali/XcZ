import { afterEach, describe, expect, it } from 'vitest';
import { describeOrder, reminderHtml, reminderSubject } from './checkoutReminder';
import { applyLiveOffer, YEAR_END_STEPS } from './paymentCatalog';

const addOn = (id: string, n: number) => ({ planId: 'addon_only_purchase', selectedAddOns: JSON.stringify({ [id]: n }) });
const DEC_27 = new Date('2026-12-27T12:00:00+05:30');
const DEC_29 = new Date('2026-12-29T12:00:00+05:30');
const JAN_2 = new Date('2027-01-02T12:00:00+05:30');
afterEach(() => applyLiveOffer(null));

describe('checkout reminder', () => {
  it('names the sale item at today\'s price and opens its popup', () => {
    applyLiveOffer(YEAR_END_STEPS[0]);
    expect(describeOrder(addOn('jd_optimization_quick_10_sale', 10), 29, DEC_27)).toEqual({ label: '10 Quick resumes', plural: true, price: 29, until: '28 Dec', path: '/?offer=quick' });
    applyLiveOffer(YEAR_END_STEPS[1]); // ordered at 19, reminded after the price went up
    expect(describeOrder(addOn('jd_optimization_smart_1_sale', 1), 19, DEC_29)).toMatchObject({ label: '1 Smart resume', price: 29, until: '30 Dec', path: '/?offer=smart' });
  });

  it('never quotes a sale or gift price that is over', () => {
    applyLiveOffer(YEAR_END_STEPS[2]);
    expect(describeOrder(addOn('jd_optimization_deep_1_sale', 1), 59, JAN_2)).toMatchObject({ label: '1 Deep resume', price: null, until: null, path: '/pricing' });
    expect(describeOrder(addOn('santa_deep_29', 1), 29, DEC_27).price).toBeNull();
    expect(reminderSubject(describeOrder(addOn('santa_deep_29', 1), 29, DEC_27))).toBe('Your 1 Deep resume is still available');
  });

  it('names other items, and falls back to "your order"', () => {
    expect(describeOrder(addOn('auto_apply_1', 1), 29)).toMatchObject({ label: '1 Auto Apply credit', price: 29, path: '/jobs' });
    expect(describeOrder(addOn('jd_optimization_smart_5', 5), 239)).toMatchObject({ label: '5 Smart resumes', price: 239, path: '/pricing' });
    expect(describeOrder(addOn('resume_score_check_single_purchase', 1), 9)).toMatchObject({ label: 'resume score check', path: '/score-checker' });
    for (const notes of [null, {}, { selectedAddOns: 'not json' }]) expect(describeOrder(notes, 99)).toMatchObject({ label: 'order', price: 99 });
  });

  it('writes the approved text with the reasons and an unsubscribe link', () => {
    applyLiveOffer(YEAR_END_STEPS[2]);
    const order = describeOrder(addOn('jd_optimization_smart_5_sale', 5), 149, new Date('2026-12-31T12:00:00+05:30'));
    expect(reminderSubject(order)).toBe('Your 5 Smart resumes for ₹149 are still available');
    const html = reminderHtml({ name: 'Ravi Kumar', order, unsubscribeUrl: 'https://primoboostai.in/unsubscribe?u=x&t=y' });
    expect(html).toContain("Hi Ravi, you didn't finish your payment for <b>5 Smart resumes (₹149)</b>. This price is available until 31 Dec.");
    expect(html).toContain('/?offer=smart&amp;utm_source=email');
    expect(html).toContain('<li>Price is too high</li>');
    expect(html).toContain('unsubscribe?u=x&amp;t=y');
  });
});
