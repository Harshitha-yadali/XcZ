// QA crew: every morning, check that everything that should run is running, and say in
// plain words what is broken. Pure checks on facts gathered by qa-crew; no AI.

/** pg_cron jobs that must exist. */
export const EXPECTED_CRONS = [
  'growth-crew', 'competitor-watch', 'site-health', 'ceo-crew', 'checkout-reminder-email',
  'publish-instagram-posts', 'job-digest-every-8-hours', 'check-job-links', 'job-marketing-email', 'qa-crew', 'jobs-crew', 'sales-crew',
];
/** Tables and functions the crews and the site read. */
export const EXPECTED_OBJECTS = [
  'public.growth_reports', 'public.ai_usage', 'public.offers', 'public.support_tickets',
  'public.active_offer()', 'public.growth_numbers(timestamptz,timestamptz)', 'public.sales_numbers(timestamptz,timestamptz)',
];
/** GitHub workflows whose last run must not have failed (CI fails on old lint, so it is left out). */
export const WATCHED_WORKFLOWS = ['Instagram Reels', 'Auto-fix site problem'];

export interface QaState {
  crons: string[];
  missing_objects: string[];
  http_errors: { status: number; body: string; n: number }[];
  instagram_stuck: number;
  last_reports: Record<string, string | null>; // mode -> latest created_at
  funnel: Record<string, number>; // last 24h, people per event
  workflows: { name: string; conclusion: string | null; url: string }[];
}

const HOUR = 3600_000;
const age = (iso: string | null | undefined, now: number) => (iso ? (now - Date.parse(iso)) / HOUR : Infinity);

/** Every broken thing, as "what: what it means". Empty means all good. */
export function findBroken(s: QaState, now: Date): string[] {
  const t = now.getTime();
  const out: string[] = [];
  for (const c of EXPECTED_CRONS.filter((c) => !s.crons.includes(c))) out.push(`Cron job "${c}" is missing: that job never runs. Run its migration again.`);
  for (const o of s.missing_objects) out.push(`Database object ${o} is missing: its migration was not run.`);
  for (const e of s.http_errors) {
    out.push(e.status === 401 && /JWT/i.test(e.body)
      ? `${e.n} scheduled calls were refused with "Invalid JWT" in 24h: a cron-called function was deployed without --no-verify-jwt, so it never runs.`
      : `${e.n} scheduled calls failed with HTTP ${e.status} in 24h: ${e.body.slice(0, 100)}`);
  }
  if (s.instagram_stuck > 0) out.push(`${s.instagram_stuck} Instagram reels have waited over 6 hours to render: nothing is being posted.`);
  const due: [string, number, string][] = [['daily', 26, 'Growth crew daily note'], ['competitors', 8 * 24 + 2, 'Competitor watch'], ['ceo', 8 * 24 + 2, 'CEO crew'], ['jobs', 26, 'Jobs crew'], ['sales', 26, 'Sales crew']];
  for (const [mode, hours, name] of due) {
    // Never reported = not run yet (a new weekly crew waits for its first day); a missing schedule is caught above.
    if (!s.last_reports[mode]) continue;
    const h = age(s.last_reports[mode], t);
    if (h > hours) out.push(`${name} last reported ${Math.round(h)} hours ago (expected within ${hours}): its run is failing or not scheduled.`);
  }
  const f = s.funnel;
  if ((f.score_check_start ?? 0) >= 5 && (f.score_check_done ?? 0) / f.score_check_start < 0.3) {
    out.push(`Score checker: ${f.score_check_start} people started, only ${f.score_check_done ?? 0} got a result in 24h: the check is failing for most people.`);
  }
  if ((f.payment_start ?? 0) >= 8 && !f.payment_success) out.push(`${f.payment_start} people started paying and nobody finished in 24h: checkout may be broken.`);
  for (const w of s.workflows.filter((w) => WATCHED_WORKFLOWS.includes(w.name) && w.conclusion === 'failure')) {
    out.push(`GitHub workflow "${w.name}" failed on its last run: ${w.url}`);
  }
  return out;
}
