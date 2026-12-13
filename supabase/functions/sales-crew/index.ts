// Sales crew (pg_cron sales-crew, daily 09:30 IST): yesterday's sales by product, people
// lost at checkout, and whether the checkout reminder won them back, emailed to the owner.
// Advice only. POST {"preview": true} returns the note without emailing or saving.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { EmailService } from '../_shared/emailService.ts';
import { getCaller } from '../_shared/auth.ts';
import { callClaudeWithFallback } from '../ai-proxy/claude.ts';
import { planRun, reportHtml } from '../_shared/growthCrew.ts';
import { SALES_SYSTEM, type SalesNumbers, salesFacts } from '../_shared/salesCrew.ts';

const OWNER = 'primoboostai@gmail.com';
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (!(await getCaller(req)).isAdmin) return json({ error: 'Not allowed.' }, 401);
  const preview = Boolean((await req.json().catch(() => ({})))?.preview);
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const plan = planRun(new Date(), 'daily'); // yesterday IST vs the day before
  const numbers = async (from: Date, to: Date) => {
    const { data, error } = await supabase.rpc('sales_numbers', { p_from: from.toISOString(), p_to: to.toISOString() });
    if (error) throw new Error(`sales_numbers: ${error.message}`);
    return data as SalesNumbers;
  };

  try {
    const [now, prev] = await Promise.all([numbers(plan.from, plan.to), numbers(plan.prevFrom, plan.prevTo)]);
    const facts = salesFacts(plan.label, now, prev);
    const r = await callClaudeWithFallback(
      'claude-direct/smart', Deno.env.get('ANTHROPIC_API_KEY') || '', Deno.env.get('OPENROUTER_API_KEY') || '',
      facts, SALES_SYSTEM, 2000,
    );
    const note = (r.body as { choices?: { message?: { content?: string } }[] })?.choices?.[0]?.message?.content?.trim();
    if (r.status !== 200 || !note) throw new Error(`AI call failed (${r.status})`);
    const report = `${note}\n\n--- Numbers ---\n\n${facts}`;
    const title = `Daily sales note: ${plan.label}`;
    if (preview) return json({ success: true, preview, title, report });

    await supabase.from('growth_reports').insert({ mode: 'sales', numbers: { now, prev }, report });
    const sent = await new EmailService().sendEmail({ to: OWNER, subject: title, html: reportHtml(title, report).replace('Growth crew', 'Sales crew') });
    console.log('sales_crew', { emailed: sent.success, error: sent.error });
    return json({ success: true, emailed: sent.success, error: sent.error });
  } catch (e) {
    console.error('sales_crew_failed', String(e));
    return json({ error: String(e) }, 500);
  }
});
