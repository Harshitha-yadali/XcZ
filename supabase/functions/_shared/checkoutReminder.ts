// The "you didn't finish paying" email: what they were buying, from the Razorpay order's notes,
// at today's price, and the message itself. Used by send-checkout-reminder.
import { ALL_SALE_ADDON_IDS, findPaymentAddOn, findSubscriptionPlan, isQuickSaleOn, QUICK_SALE_ADDON_IDS, SALE_END_LABEL } from './paymentCatalog.ts';

const SITE = 'https://primoboostai.in';
const UTM = 'utm_source=email&utm_medium=reminder&utm_campaign=checkout';

export interface OrderDescription {
  label: string;         // "5 Smart resumes"
  plural: boolean;       // "are" or "is" available
  price: number | null;  // what it costs now; null when that is not the price they saw
  until: string | null;  // the last day of a sale price
  path: string;          // where the button takes them
}

const TIER_NAME: Record<string, string> = { quick: 'Quick resume', smart: 'Smart resume', deep: 'Deep resume' };
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** Describes an unpaid order. Call applyLiveOffer() first, so sale prices are today's. */
export function describeOrder(notes: { planId?: string; selectedAddOns?: string } | null | undefined, rupees: number, now: Date = new Date()): OrderDescription {
  const fallback = { label: 'order', plural: false, price: rupees, until: null, path: '/pricing' };
  let items: [string, number][] = [];
  try { items = Object.entries(JSON.parse(notes?.selectedAddOns || '{}')); } catch { /* fallback */ }
  const plan = notes?.planId && notes.planId !== 'addon_only_purchase' ? findSubscriptionPlan(notes.planId) : undefined;
  if (plan && !items.length && plan.optimizations > 0) {
    return { ...fallback, label: many(plan.optimizations, TIER_NAME[plan.optimizationTier ?? 'quick']), plural: plan.optimizations > 1 };
  }
  if (items.length !== 1 || (notes?.planId && notes.planId !== 'addon_only_purchase')) return fallback;

  const [id, quantity] = items[0];
  const addOn = findPaymentAddOn(id);
  const n = Number(quantity);
  if (!addOn || !(n > 0)) return fallback;
  const base = { ...fallback, plural: n > 1 };
  if (addOn.type === 'optimization') {
    const tier = addOn.optimizationTier ?? 'quick';
    const label = many(n, TIER_NAME[tier]);
    if (ALL_SALE_ADDON_IDS.includes(id) && isQuickSaleOn(now) && QUICK_SALE_ADDON_IDS.includes(id)) {
      return { ...base, label, price: (addOn.price * n) / addOn.quantity, until: SALE_END_LABEL, path: `/?offer=${tier}` };
    }
    // A sale or gift price that is over: name the item, not the old price.
    return { ...base, label, price: id.endsWith('_sale') || id.startsWith('santa_') ? null : rupees };
  }
  if (addOn.type === 'score_check') return { ...fallback, label: 'resume score check', price: id.startsWith('santa_') ? null : rupees, path: '/score-checker' };
  if (addOn.type === 'auto_apply') return { ...base, label: many(n, 'Auto Apply credit'), path: '/jobs' };
  return fallback;
}

/** Any sign of money at Razorpay: captured, held, or taken and given back. */
export function orderLooksPaid(order: { status?: string; amount_paid?: number }, payments: { items?: { status?: string }[] }): boolean {
  return order.status === 'paid' || Number(order.amount_paid) > 0 ||
    (payments.items ?? []).some((p) => ['authorized', 'captured', 'refunded'].includes(p.status ?? ''));
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const firstName = (name: string) => (name || '').trim().split(/\s+/)[0] || 'there';

export function reminderSubject(order: OrderDescription): string {
  return `Your ${order.label}${order.price === null ? '' : ` for ₹${order.price}`} ${order.plural ? 'are' : 'is'} still available`;
}

const REASONS = ["UPI or card didn't work", 'Price is too high', "I wasn't sure what I'd get", 'Just looking'];

export function reminderHtml(opts: { name: string; order: OrderDescription; unsubscribeUrl: string }): string {
  const { name, order, unsubscribeUrl } = opts;
  const link = `${SITE}${order.path}${order.path.includes('?') ? '&' : '?'}${UTM}`;
  const item = /^\d/.test(order.label) ? order.label : `your ${order.label}`;
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f1f5f9;font-family:Segoe UI,Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9"><tr><td align="center" style="padding:24px 12px">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
  <tr><td style="background:#ffffff;padding:24px;border-radius:16px;color:#334155;font-size:15px;line-height:1.6">
    Hi ${esc(firstName(name))}, you didn't finish your payment for <b>${esc(item)}${order.price === null ? '' : ` (₹${order.price})`}</b>.${order.until ? ` This price is available until ${order.until}.` : ''}
    <div><a href="${esc(link)}" style="display:inline-block;margin-top:16px;background:#10b981;color:#ffffff;text-decoration:none;font-weight:800;font-size:15px;padding:12px 22px;border-radius:8px">Complete my payment</a></div>
    <div style="margin-top:22px">Did something go wrong? Reply with a number:</div>
    <ol style="margin:6px 0 0;padding-left:22px">${REASONS.map((r) => `<li>${r}</li>`).join('')}</ol>
    <div style="margin-top:18px">If money was deducted but you didn't get your credits, reply and we'll fix it.</div>
  </td></tr>
  <tr><td style="padding:18px 12px;text-align:center;font-size:12px;color:#94a3b8;line-height:1.6">
    You're getting this because you started a purchase on PrimoBoost AI.<br>
    <a href="${esc(unsubscribeUrl)}" style="color:#64748b">Unsubscribe from PrimoBoost emails</a>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}
