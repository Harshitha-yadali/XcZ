// QA crew (pg_cron qa-crew, daily 08:00 IST): checks that every scheduled job, table,
// crew report, Instagram post and GitHub workflow is actually working, and emails the
// owner what is broken in plain words. POST {"preview": true} returns it without emailing.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { EmailService } from '../_shared/emailService.ts';
import { getCaller } from '../_shared/auth.ts';
import { reportHtml } from '../_shared/growthCrew.ts';
import { EXPECTED_OBJECTS, findBroken, type QaState } from '../_shared/qaCrew.ts';

const OWNER = 'primoboostai@gmail.com';
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** Latest run of each workflow (public repo, so no token needed). */
async function workflows(): Promise<QaState['workflows']> {
  const res = await fetch('https://api.github.com/repos/Harshitha-yadali/XcZ/actions/runs?per_page=50', {
    headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'primoboost-qa' },
  });
  if (!res.ok) return [];
  const latest = new Map<string, QaState['workflows'][number]>();
  for (const r of (await res.json()).workflow_runs ?? []) {
    if (r.status === 'completed' && !latest.has(r.name)) latest.set(r.name, { name: r.name, conclusion: r.conclusion, url: r.html_url });
  }
  return [...latest.values()];
}

Deno.serve(async (req) => {
  if (!(await getCaller(req)).isAdmin) return json({ error: 'Not allowed.' }, 401);
  const preview = Boolean((await req.json().catch(() => ({})))?.preview);
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  try {
    const [{ data, error }, wf] = await Promise.all([supabase.rpc('qa_state', { p_objects: EXPECTED_OBJECTS }), workflows()]);
    if (error) throw new Error(`qa_state: ${error.message}`);
    const state = { ...(data as Omit<QaState, 'workflows'>), workflows: wf };
    const broken = findBroken(state, new Date());
    const today = new Date().toISOString().slice(0, 10);
    const title = broken.length ? `QA: ${broken.length} broken (${today})` : `QA: all working (${today})`;
    const report = broken.length ? broken.map((b) => `- ${b}`).join('\n') : 'Every scheduled job, crew report, Instagram post and workflow checked out.';
    if (preview) return json({ success: true, preview, title, broken, state });
    const sent = await new EmailService().sendEmail({ kind: 'internal', to: OWNER, subject: title, html: reportHtml(title, report).replace('Growth crew', 'QA crew') });
    console.log('qa_crew', { broken: broken.length, emailed: sent.success });
    return json({ success: true, broken, emailed: sent.success });
  } catch (e) {
    console.error('qa_crew_failed', String(e));
    return json({ error: String(e) }, 500);
  }
});
