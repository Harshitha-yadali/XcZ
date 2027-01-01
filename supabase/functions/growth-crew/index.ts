// Growth crew report, emailed to the owner. Called daily at 09:00 IST by pg_cron
// (growth-crew); Mondays run the full weekly meeting. POST {"preview": true}
// returns the report without emailing or saving; {"mode": "weekly"} forces a mode.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { EmailService } from '../_shared/emailService.ts';
import { getCaller } from '../_shared/auth.ts';
import { callClaudeWithFallback } from '../ai-proxy/claude.ts';
import {
  CHAIR_SYSTEM, DAILY_SYSTEM, FINANCE_SYSTEM, MARKETING_SYSTEM, type Mode, type Numbers, factsText, planRun, reportHtml,
} from '../_shared/growthCrew.ts';

const OWNER = 'primoboostai@gmail.com';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

async function ask(system: string, prompt: string, maxTokens: number): Promise<string> {
  const r = await callClaudeWithFallback(
    'claude-direct/smart', Deno.env.get('ANTHROPIC_API_KEY') || '', Deno.env.get('OPENROUTER_API_KEY') || '',
    prompt, system, maxTokens,
  );
  const text = (r.body as any)?.choices?.[0]?.message?.content;
  if (r.status !== 200 || !text) throw new Error(`AI call failed (${r.status})`);
  return text.trim();
}

Deno.serve(async (req) => {
  if (!(await getCaller(req)).isAdmin) return json({ error: 'Not allowed.' }, 401);
  const body = await req.json().catch(() => ({}));
  const preview = Boolean(body?.preview);
  const force: Mode | undefined = body?.mode === 'weekly' || body?.mode === 'daily' ? body.mode : undefined;

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const plan = planRun(new Date(), force);
  const numbers = async (from: Date, to: Date) => {
    const { data, error } = await supabase.rpc('growth_numbers', { p_from: from.toISOString(), p_to: to.toISOString() });
    if (error) throw new Error(error.message);
    return data as Numbers;
  };

  try {
    const [now, prev, fails] = await Promise.all([
      numbers(plan.from, plan.to), numbers(plan.prevFrom, plan.prevTo),
      supabase.from('funnel_events').select('meta').eq('event', 'payment_failed')
        .gte('created_at', plan.from.toISOString()).lt('created_at', plan.to.toISOString()),
    ]);
    // Why payments "failed": most are people closing the Razorpay window, not real failures.
    const reasons: Record<string, number> = {};
    for (const f of fails.data ?? []) { const r = String(f.meta?.reason || 'unknown'); reasons[r] = (reasons[r] ?? 0) + 1; }
    const facts = factsText(plan, now, prev, Deno.env.get('GROWTH_MONTHLY_COSTS') || '', fails.error ? undefined : reasons);

    let report: string;
    if (plan.mode === 'daily') {
      report = await ask(DAILY_SYSTEM, facts, 2000);
    } else {
      const { data: last } = await supabase.from('growth_reports').select('report, created_at')
        .eq('mode', 'weekly').order('created_at', { ascending: false }).limit(1).maybeSingle();
      const lastWeek = last ? `Last week's meeting summary (${last.created_at.slice(0, 10)}):\n${last.report.split('\n--- Discussion ---')[0]}` : 'No earlier meeting.';
      const base = `${facts}\n\n${lastWeek}`;
      // Generous caps: the OpenRouter fallback model's hidden reasoning counts against them
      // (a 1000 cap cut the first summary off mid-sentence).
      const marketing = await ask(MARKETING_SYSTEM, base, 3000);
      const finance = await ask(FINANCE_SYSTEM, `${base}\n\nMarketing lead proposes:\n${marketing}`, 3000);
      const summary = await ask(CHAIR_SYSTEM, `${base}\n\nMarketing lead:\n${marketing}\n\nFinance lead:\n${finance}`, 3000);
      report = `${summary}\n\n--- Discussion ---\n\nMARKETING LEAD\n${marketing}\n\nFINANCE LEAD\n${finance}`;
    }

    const title = `${plan.mode === 'weekly' ? 'Weekly growth meeting' : 'Daily growth note'}: ${plan.label}`;
    if (preview) return json({ success: true, preview, title, facts, report });

    await supabase.from('growth_reports').insert({ mode: plan.mode, numbers: { now, prev }, report });
    const sent = await new EmailService().sendEmail({ kind: 'internal', to: OWNER, subject: title, html: reportHtml(title, report) });
    console.log('growth_crew', { mode: plan.mode, emailed: sent.success, error: sent.error });
    return json({ success: true, mode: plan.mode, emailed: sent.success, error: sent.error });
  } catch (e) {
    console.error('growth_crew_failed', String(e));
    return json({ error: String(e) }, 500);
  }
});
