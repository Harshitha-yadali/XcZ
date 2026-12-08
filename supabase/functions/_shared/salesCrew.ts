// Sales crew: turns sales_numbers into plain facts for the AI note. Used by sales-crew.
import { COMPANY } from './growthCrew.ts';

export interface SalesNumbers {
  products: { product: string; orders: number; paid: number; revenue_inr: number }[];
  buyers: number;
  repeat_buyers: number;
  lost_people: number;
  lost_value_inr: number;
  reminders_sent: number;
  reminders_won: number;
  coupons: Record<string, number>;
}

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : 'n/a');

export function salesFacts(label: string, now: SalesNumbers, prev: SalesNumbers): string {
  const before = new Map(prev.products.map((p) => [p.product, p]));
  const products = now.products.map((p) => {
    const b = before.get(p.product);
    return `  ${p.product}: ${p.paid} paid of ${p.orders} checkouts (${pct(p.paid, p.orders)}), ₹${p.revenue_inr}` +
      ` (before: ${b ? `${b.paid} of ${b.orders}, ₹${b.revenue_inr}` : 'none'})`;
  }).join('\n');
  const coupons = Object.entries(now.coupons).map(([c, n]) => `${c} ${n}`).join(', ');
  return [
    `Day: ${label} (IST), compared with the day before.`,
    `Sales by product:\n${products || '  no checkouts'}`,
    `Buyers: ${now.buyers} (before ${prev.buyers}), of them repeat buyers: ${now.repeat_buyers} (before ${prev.repeat_buyers}).`,
    `Lost: ${now.lost_people} people opened checkout and have not paid since, worth ₹${now.lost_value_inr} (before: ${prev.lost_people}, ₹${prev.lost_value_inr}).`,
    `Checkout reminder emails: ${now.reminders_sent} sent, ${now.reminders_won} of those people paid within 3 days (before: ${prev.reminders_won} of ${prev.reminders_sent}). Yesterday's reminders may still convert.`,
    `Coupons used on paid orders: ${coupons || 'none'}.`,
  ].join('\n\n');
}

export const SALES_SYSTEM = `${COMPANY}
You are the sales lead writing Karthik's 9:30 AM sales note. Max 150 words:
- What sold: best product by revenue, and any product people open but almost never pay for.
- Lost sales: how many people and ₹ left at checkout, and whether the reminder email is winning any back.
- Up to 2 concrete sales actions for today (e.g. a price, plan or checkout-page change, a reminder text change). Each with the number it should move.
A single day is noisy: do not call a change a trend. Never suggest emailing or messaging customers without Karthik's approval.`;
