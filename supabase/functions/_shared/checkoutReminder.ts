// The "you didn't finish paying" email: what they were buying, by the order's amount,
// and the message itself. Used by send-checkout-reminder.
import { paymentAddOns, paymentPlans, isQuickSaleOn, SALE_END_LABEL } from './paymentCatalog.ts';

const SITE = 'https://primoboostai.in';
const UTM = 'utm_source=email&utm_medium=reminder&utm_campaign=checkout';

export interface OrderDescription {
  label: string;        // "5 Quick Scans"
  plural: boolean;      // "are" or "is" waiting
  path: string;         // where the button takes them
  quickSale: boolean;   // a Quick Scan pack bought while the sale runs
}

const TIER_NAME: Record<string, string> = { quick: 'Quick Scan', smart: 'Smart Optimize', deep: 'Deep Optimize' };
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

/** Names an unpaid order from its amount in rupees; a plain "your order" when nothing matches. */
export function describeOrder(rupees: number, now: Date = new Date()): OrderDescription {
  const addOn = paymentAddOns.find((a) => a.price === rupees);
  if (addOn?.type === 'optimization') {
    const n = addOn.quantity;
    const tier = TIER_NAME[addOn.optimizationTier ?? 'quick'];
    return { label: many(n, tier), plural: n > 1, path: '/pricing', quickSale: addOn.optimizationTier === 'quick' && isQuickSaleOn(now) };
  }
  if (addOn?.type === 'score_check') return { label: 'your resume score check', plural: false, path: '/score-checker', quickSale: false };
  if (addOn?.type === 'auto_apply') return { label: many(addOn.quantity, 'Auto Apply credit'), plural: addOn.quantity > 1, path: '/jobs', quickSale: false };
  const plan = paymentPlans.find((p) => p.price === rupees && p.optimizationTier);
  if (plan) {
    const n = plan.optimizations;
    return { label: many(n, TIER_NAME[plan.optimizationTier!]), plural: n > 1, path: '/pricing', quickSale: plan.optimizationTier === 'quick' && isQuickSaleOn(now) };
  }
  return { label: 'your order', plural: false, path: '/pricing', quickSale: false };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const firstName = (name: string) => (name || '').trim().split(/\s+/)[0] || 'there';

export function reminderSubject(order: OrderDescription, rupees: number): string {
  return `Your ${order.label} for ₹${rupees} ${order.plural ? 'are' : 'is'} still waiting`;
}

export function reminderHtml(opts: { name: string; order: OrderDescription; rupees: number; unsubscribeUrl: string }): string {
  const { name, order, rupees, unsubscribeUrl } = opts;
  const link = `${SITE}${order.path}?${UTM}`;
  const sale = order.quickSale
    ? `<div style="margin-top:14px;padding:12px 14px;border-radius:10px;background:#fef3c7;color:#92400e;font-size:14px;font-weight:600">⏰ Placement Season Sale price. It ends on ${SALE_END_LABEL}.</div>`
    : '';
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;background:#f1f5f9;font-family:Segoe UI,Arial,sans-serif">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9"><tr><td align="center" style="padding:24px 12px">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
  <tr><td style="background:linear-gradient(135deg,#10b981,#06b6d4);background-color:#10b981;border-radius:16px 16px 0 0;padding:28px 24px;color:#ffffff">
    <div style="font-size:13px;font-weight:700;letter-spacing:1px;opacity:.9">PRIMOBOOST AI</div>
    <div style="font-size:24px;font-weight:800;margin-top:8px;line-height:1.25">Hi ${esc(firstName(name))}, you didn't finish your order</div>
  </td></tr>
  <tr><td style="background:#ffffff;padding:22px 24px;border-radius:0 0 16px 16px;color:#334155;font-size:15px;line-height:1.6">
    You opened checkout for <b>${esc(order.label)}</b> for <b>₹${rupees}</b>, but the payment didn't complete.
    ${sale}
    <div style="margin-top:16px">If the payment page closed or UPI didn't open, you can pick up where you left off:</div>
    <a href="${link}" style="display:inline-block;margin-top:14px;background:#10b981;color:#ffffff;text-decoration:none;font-weight:800;font-size:15px;padding:12px 22px;border-radius:8px">Complete my order →</a>
    <div style="margin-top:18px;font-size:13px;color:#64748b">If money was deducted but you didn't get your credits, or payment keeps failing, just reply to this email and we'll sort it out.</div>
  </td></tr>
  <tr><td style="padding:18px 12px;text-align:center;font-size:12px;color:#94a3b8;line-height:1.6">
    You're getting this because you started a purchase on PrimoBoost AI.<br>
    <a href="${esc(unsubscribeUrl)}" style="color:#64748b">Unsubscribe from PrimoBoost emails</a>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;
}
