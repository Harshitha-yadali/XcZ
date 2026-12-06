// Growth crew: a marketing lead and a finance lead (Claude) read the real funnel
// and payment numbers and report to Karthik. Daily = short note on yesterday;
// Monday = full meeting on last week (marketing proposes, finance checks, chair decides).
// They only advise: nothing is sent, posted or changed except the report email.

const IST_MS = 5.5 * 3600 * 1000;
const DAY_MS = 86400 * 1000;

export type Mode = 'daily' | 'weekly';
export interface RunPlan { mode: Mode; from: Date; to: Date; prevFrom: Date; prevTo: Date; label: string }

/** Monday (IST) runs the weekly meeting on the last 7 IST days; other days cover yesterday. */
export function planRun(now: Date, force?: Mode): RunPlan {
  const ist = new Date(now.getTime() + IST_MS);
  const todayStart = new Date(Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate()) - IST_MS);
  const mode: Mode = force ?? (ist.getUTCDay() === 1 ? 'weekly' : 'daily');
  const span = mode === 'weekly' ? 7 * DAY_MS : DAY_MS;
  const from = new Date(todayStart.getTime() - span);
  const day = (d: Date) => new Date(d.getTime() + IST_MS).toISOString().slice(0, 10);
  const label = mode === 'weekly' ? `${day(from)} to ${day(new Date(todayStart.getTime() - DAY_MS))}` : day(from);
  return { mode, from, to: todayStart, prevFrom: new Date(from.getTime() - span), prevTo: from, label };
}

export interface Numbers {
  funnel: Record<string, number>;
  payments: { started: number; paid: number; failed: number; revenue_inr: number };
  /** AI spend from ai_usage; absent before cost tracking started (2026-12-05). */
  ai?: { calls: number; cost_usd: number; unpriced_calls: number; by_model: Record<string, number> };
}

const USD_INR = 85;

function aiLine(now: Numbers, prev: Numbers): string {
  if (!now.ai?.calls) return 'AI cost: no data (tracking started 2026-12-05).';
  const inr = (usd: number) => `₹${Math.round(usd * USD_INR)}`;
  const models = Object.entries(now.ai.by_model).map(([m, c]) => `${m} ${inr(c)}`).join(', ');
  const perOrder = now.payments.paid ? `, ${inr(now.ai.cost_usd / now.payments.paid)} per paid order` : '';
  return `AI cost (real, at ₹${USD_INR}/$): ${inr(now.ai.cost_usd)} over ${now.ai.calls} calls${perOrder} (before: ${prev.ai?.calls ? inr(prev.ai.cost_usd) : 'no data'}). By model: ${models}.${now.ai.unpriced_calls ? ` ${now.ai.unpriced_calls} calls had no price.` : ''}`;
}

const FUNNEL_ORDER = [
  'home_view', 'jobs_view', 'signup', 'score_check_view', 'score_check_start', 'score_check_done',
  'fix_resume_click', 'optimizer_view', 'tier_picked', 'boost_done', 'payment_start', 'payment_success',
  'optimize_done', 'auto_apply_click',
];

/** Plain-text facts for the crew: this period next to the one before. */
/** What each payment_failed reason means; only some are real failures. */
const FAIL_MEANING: Record<string, string> = {
  cancelled: 'person closed the Razorpay window, not a failure',
  order_failed: 'our server refused to create the order, a real problem on our side',
  verify_failed: 'paid but our check refused it, real: check Razorpay',
  verify_error: 'paid but our check errored, real: check Razorpay',
  error: 'checkout crashed, real',
};

/** payment_failed events by reason, explained, e.g. "cancelled 5 (person closed ...)". */
export function failReasonsText(reasons: Record<string, number>): string {
  const parts = Object.entries(reasons).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
    .map(([r, n]) => `${r} ${n} (${FAIL_MEANING[r] ?? 'unknown reason'})`);
  const real = Object.entries(reasons).filter(([r]) => r !== 'cancelled').reduce((t, [, n]) => t + n, 0);
  return parts.length
    ? `payment_failed events by reason: ${parts.join('; ')}. Real failures: ${real}. The payments table only counts failures Razorpay reports, so cancels and order_failed never show there.`
    : 'payment_failed events: none.';
}

export function factsText(plan: RunPlan, now: Numbers, prev: Numbers, costs: string, failReasons?: Record<string, number>): string {
  const events = [...FUNNEL_ORDER, ...Object.keys({ ...now.funnel, ...prev.funnel }).filter((e) => !FUNNEL_ORDER.includes(e)).sort()];
  const funnel = events
    .filter((e) => now.funnel[e] || prev.funnel[e])
    .map((e) => `  ${e}: ${now.funnel[e] ?? 0} (before: ${prev.funnel[e] ?? 0})`).join('\n');
  const p = now.payments, q = prev.payments;
  const rate = (x: typeof p) => (x.started ? `${Math.round((x.paid / x.started) * 100)}%` : 'n/a');
  return [
    `Period: ${plan.label} (IST), compared with the ${plan.mode === 'weekly' ? '7 days' : 'day'} before.`,
    `Funnel, unique people per step:\n${funnel || '  no events'}`,
    `Payments (paid orders only, ₹): started ${p.started} (before ${q.started}), paid ${p.paid} (before ${q.paid}), failed ${p.failed} (before ${q.failed}), success rate ${rate(p)} (before ${rate(q)}), revenue ₹${p.revenue_inr} (before ₹${q.revenue_inr}).`,
    ...(failReasons ? [failReasonsText(failReasons)] : []),
    aiLine(now, prev),
    `Monthly costs known: ${costs || 'unknown'}.`,
  ].join('\n\n');
}

export const COMPANY = `PrimoBoost AI (primoboostai.in): resume optimizer, ATS score checker, job listings, Auto Apply. Buyers: job seekers in India, mostly freshers, paying ₹9 to a few hundred rupees through Razorpay. Run by one founder, Karthik. Channels: Instagram job reels, daily job marketing email, SEO blog/job pages, AdSense on content pages only.
Rules for everyone: never invent a measured number; say "no data" when a measurement is missing. Targets, hours and costs may be your best estimate, marked "(estimate)". No fake scores, reviews, urgency or testimonials. You only advise; Karthik approves every action. Plain short English, explain any jargon in a few words.`;

export const DAILY_SYSTEM = `${COMPANY}
You are the marketing lead and finance lead writing Karthik's 9 AM daily note together. Max 120 words:
- Money: revenue, paid orders, payment success rate, vs the day before.
- Funnel: the one step losing the most people, and whether it got better or worse.
- One thing to do today (marketing), and one money warning if any (finance). If nothing stands out, say so.
A single day is noisy: do not call a change a trend.`;

export const MARKETING_SYSTEM = `${COMPANY}
You are the marketing lead. Goal: more paying users this week. Find the funnel step that loses the most people; fix leaks before buying traffic. Propose at most 3 actions. For each: what to do, which funnel number it should move and by how much, cost in ₹ and hours, how we know in 7 days. Prefer free or cheap actions. If last week's decisions are given, say first whether each one worked, from the numbers.`;

export const FINANCE_SYSTEM = `${COMPANY}
You are the finance lead. Goal: growth that makes money, not growth that burns it. First the money report: revenue, paid orders, average order value, payment success rate, known costs, profit = revenue − known costs (list unknown costs). Show the math. Then answer the marketing lead's proposals one by one: yes / no / "yes if" with a spend limit, with cost and payback. Flag payment or pricing problems.`;

export const CHAIR_SYSTEM = `${COMPANY}
You chair the weekly growth meeting between the marketing lead and the finance lead. Write Karthik's one-page summary:
1. Numbers this week vs last week, 3 to 5 lines.
2. Did last week's decisions work? One line each, or "no earlier decisions".
3. Up to 3 decisions to approve. Each: action, cost, the number it should move, check date, and "both agree" or the disagreement in one line per side.
Keep only proposals the finance lead did not reject. Max 300 words.`;

/** Minimal markdown-ish text to email HTML: escaped, bold, line breaks kept. */
export function reportHtml(title: string, text: string): string {
  const esc = text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^#{1,6} (.*)$/gm, '<b>$1</b>');
  return `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;max-width:680px"><h2 style="font-size:18px">${title}</h2><div style="white-space:pre-wrap">${esc}</div><p style="color:#888;font-size:12px">Growth crew, PrimoBoost AI. Advice only: nothing was sent, posted or changed.</p></div>`;
}
