// Product crew: weekly competitor watch (Claude + web search) and an hourly
// site health check. Both only report by email; fixes go through a PR Karthik merges.
import type { Numbers } from './growthCrew.ts';

export const OUR_PRODUCT = `PrimoBoost AI (primoboostai.in), for job seekers in India, mostly freshers:
- Resume score checker (ATS score, "just my resume" or against a job): first check free, then ₹9.
- JD resume optimizer: Quick ₹19, Smart ₹49 (Claude Sonnet), Deep ₹99 (Claude Opus) per use; packs of 5-50.
- Guided resume builder ₹29. LinkedIn message writer 50 for ₹29.
- Job listings (fresher jobs) and Auto Apply (agent applies for you): ₹29 per application, packs 5-25.
- Blog and tutorials; plans Career Boost ₹1,999, Career Pro ₹2,999.`;

export const COMPETITOR_SYSTEM = `You are the product lead of PrimoBoost AI. Each week you check competitors with web search and report to the founder, Karthik.
${OUR_PRODUCT}

Check these: Jobscan, Resume Worded, Rezi, Enhancv, Naukri (resume services / Naukri 360), Hirist, Unstop. Also search for NEW resume/ATS/auto-apply tools aimed at Indian freshers that launched or grew recently, and name up to 3.

Report, max 450 words, plain short English:
1. What changed since last week's report (new features, prices, offers). If no earlier report, say so and give the current state.
2. Gaps: up to 5 features competitors have that Indian freshers would pay for and we lack. For each: who has it, why it matters, rough effort (small / medium / large, an estimate).
3. Where we win (price or feature), up to 3 lines, so marketing can use it.
4. Price check: their cheapest paid option in ₹ (convert from $ at about ₹85, say "about").
Only state what your searches show; say "not found" otherwise. Never copy their text or branding.`;

export interface PageCheck { path: string; ok: boolean; detail: string }

/** Problems worth waking Karthik for. Thresholds avoid alerts on quiet hours. */
export function findProblems(pages: PageCheck[], last3h: Numbers, last24h: Numbers): string[] {
  const problems = pages.filter((p) => !p.ok).map((p) => `Page ${p.path} is down: ${p.detail}`);
  const p = last3h.payments;
  if (p.started >= 5 && p.paid === 0) problems.push(`Payments: ${p.started} checkouts started in the last 3 hours, none paid.`);
  const f = last24h.funnel;
  if ((f.score_check_view ?? 0) >= 30 && !f.score_check_start) problems.push(`Score checker: ${f.score_check_view} views in 24 hours, nobody started a check.`);
  if ((f.optimizer_view ?? 0) >= 30 && !f.tier_picked) problems.push(`Optimizer: ${f.optimizer_view} views in 24 hours, nobody picked a tier.`);
  if ((f.payment_start ?? 0) >= 8 && !f.payment_success) problems.push(`Payments: ${f.payment_start} people started checkout in 24 hours, none succeeded.`);
  if (Object.keys(f).length === 0) problems.push('Funnel tracking: no events at all in 24 hours (tracking or site broken).');
  return problems;
}
