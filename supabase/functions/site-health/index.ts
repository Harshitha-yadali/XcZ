// Hourly site health check (pg_cron site-health). Emails the owner only when
// something is wrong, at most once per 6 hours for the same set of problems.
// POST {"preview": true} returns the checks without emailing or saving.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { EmailService } from '../_shared/emailService.ts';
import { getCaller } from '../_shared/auth.ts';
import { reportHtml, type Numbers } from '../_shared/growthCrew.ts';
import { findProblems, type PageCheck } from '../_shared/productCrew.ts';

const OWNER = 'primoboostai@gmail.com';
const SITE = 'https://primoboostai.in';
const PAGES = ['/', '/score-checker', '/pricing', '/jobs'];
const HOUR = 3600 * 1000;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

async function checkPage(path: string): Promise<PageCheck> {
  try {
    const res = await fetch(SITE + path, { signal: AbortSignal.timeout(20_000), headers: { 'User-Agent': 'PrimoBoost-health-check' } });
    if (!res.ok) return { path, ok: false, detail: `HTTP ${res.status}` };
    const bundle = (await res.text()).match(/\/assets\/index-[\w-]+\.js/)?.[0];
    if (!bundle) return { path, ok: false, detail: 'page has no app script' };
    const js = await fetch(SITE + bundle, { method: 'HEAD', signal: AbortSignal.timeout(20_000) });
    return js.ok ? { path, ok: true, detail: '' } : { path, ok: false, detail: `app script HTTP ${js.status}` };
  } catch (e) {
    return { path, ok: false, detail: String(e).slice(0, 120) };
  }
}

Deno.serve(async (req) => {
  if (!(await getCaller(req)).isAdmin) return json({ error: 'Not allowed.' }, 401);
  const preview = Boolean((await req.json().catch(() => ({})))?.preview);
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const now = Date.now();
  const numbers = async (ms: number) => {
    const { data, error } = await supabase.rpc('growth_numbers', {
      p_from: new Date(now - ms).toISOString(), p_to: new Date(now).toISOString(),
    });
    if (error) throw new Error(error.message);
    return data as Numbers;
  };

  try {
    const [pages, last3h, last24h] = await Promise.all([Promise.all(PAGES.map(checkPage)), numbers(3 * HOUR), numbers(24 * HOUR)]);
    const problems = findProblems(pages, last3h, last24h);
    if (preview || problems.length === 0) return json({ success: true, preview, problems, pages });

    const key = problems.map((p) => p.split(':')[0]).sort().join('|');
    const { data: recent } = await supabase.from('growth_reports').select('numbers')
      .eq('mode', 'health').gte('created_at', new Date(now - 6 * HOUR).toISOString());
    if ((recent ?? []).some((r) => r.numbers?.key === key)) return json({ success: true, problems, alerted: false, reason: 'already alerted' });

    const report = `${problems.map((p) => `- ${p}`).join('\n')}\n\nThe product crew is looking for a code fix; a PR comes if it finds one. Check https://primoboostai.in and Admin → Funnel.`;
    await supabase.from('growth_reports').insert({ mode: 'health', numbers: { key, problems }, report });
    const title = `⚠ Site problem: ${problems[0].slice(0, 60)}`;
    const sent = await new EmailService().sendEmail({ kind: 'internal', to: OWNER, subject: title, html: reportHtml('Site health alert', report) });
    // Product crew auto-fix (.github/workflows/auto-fix.yml). The repo is public: no numbers.
    let dispatched = false;
    const gh = Deno.env.get('GITHUB_DISPATCH_TOKEN');
    if (gh) {
      const res = await fetch('https://api.github.com/repos/Harshitha-yadali/XcZ/dispatches', {
        method: 'POST',
        headers: { Authorization: `Bearer ${gh}`, Accept: 'application/vnd.github+json', 'User-Agent': 'primoboost-site-health' },
        body: JSON.stringify({ event_type: 'site-problem', client_payload: { key, problems: problems.map((p) => `- ${p.replace(/\d+/g, 'N')}`).join('\n') } }),
      });
      dispatched = res.ok;
    }
    console.log('site_health_alert', { problems, emailed: sent.success, dispatched });
    return json({ success: true, problems, alerted: sent.success, dispatched });
  } catch (e) {
    console.error('site_health_failed', String(e));
    return json({ error: String(e) }, 500);
  }
});
