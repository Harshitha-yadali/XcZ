import { describe, expect, it } from 'vitest';
import { describeOrder, reminderHtml, reminderSubject } from './checkoutReminder';

const DURING_SALE = new Date('2026-12-05T12:00:00+05:30');
const AFTER_SALE = new Date('2026-12-12T12:00:00+05:30');

describe('checkout reminder', () => {
  it('names a sale pack by its amount and mentions the sale only while it runs', () => {
    expect(describeOrder(45, DURING_SALE)).toEqual({ label: '5 Quick Scans', plural: true, path: '/pricing', quickSale: true });
    expect(describeOrder(45, AFTER_SALE).quickSale).toBe(false);
  });

  it('names single plans, score checks and Auto Apply, and falls back to "your order"', () => {
    expect(describeOrder(49, AFTER_SALE).label).toBe('1 Smart Optimize');
    expect(describeOrder(9, AFTER_SALE)).toMatchObject({ label: 'your resume score check', path: '/score-checker' });
    expect(describeOrder(129, AFTER_SALE)).toMatchObject({ label: '5 Auto Apply credits', path: '/jobs' });
    expect([149, 39, 59].map((r) => describeOrder(r, AFTER_SALE).label)).toEqual(['5 Smart Optimizes', '1 Smart Optimize', '1 Deep Optimize']); // Year-End Offer
    expect(describeOrder(12345, AFTER_SALE).label).toBe('your order');
  });

  it('writes the subject and body with the right grammar, price and an unsubscribe link', () => {
    const order = describeOrder(45, DURING_SALE);
    expect(reminderSubject(order, 45)).toBe('Your 5 Quick Scans for ₹45 are still waiting');
    const html = reminderHtml({ name: 'Ravi Kumar', order, rupees: 45, unsubscribeUrl: 'https://primoboostai.in/unsubscribe?u=x&t=y' });
    expect(html).toContain('Hi Ravi,');
    expect(html).toContain('Placement Season Sale');
    expect(html).toContain('unsubscribe?u=x&amp;t=y');
    expect(html).not.toContain('No money was taken');
  });
});
