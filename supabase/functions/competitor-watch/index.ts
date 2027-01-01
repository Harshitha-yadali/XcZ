// Weekly competitor watch (pg_cron competitor-watch, Monday 09:15 IST): Claude
// with web search compares competitors with PrimoBoost and emails the owner.
// POST {"preview": true} returns the report without emailing or saving.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { EmailService } from '../_shared/emailService.ts';
import { getCaller } from '../_shared/auth.ts';
import { reportHtml } from '../_shared/growthCrew.ts';
import { COMPETITOR_SYSTEM } from '../_shared/productCrew.ts';

const OWNER = 'primoboostai@gmail.com';

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** One research turn; resumes on pause_turn (long server-side search runs). */
async function research(prompt: string): Promise<string> {
  const messages: unknown[] = [{ role: 'user', content: prompt }];
  for (let i = 0; i < 4; i++) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': Deno.env.get('ANTHROPIC_API_KEY') || '', 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-opus-5-5',
        max_tokens: 16000,
        output_config: { effort: 'medium' },
        system: COMPETITOR_SYSTEM,
        tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 15, user_location: { type: 'approximate', country: 'IN' } }],
        messages,
      }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(`Claude ${res.status}: ${body?.error?.message ?? 'request failed'}`);
    if (body.stop_reason === 'refusal') throw new Error('Claude declined the research request');
    if (body.stop_reason === 'pause_turn') { messages.push({ role: 'assistant', content: body.content }); continue; }
    const text = (body.content as { type: string; text?: string }[]).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    if (!text) throw new Error(`Claude returned no report (stop: ${body.stop_reason})`);
    return text;
  }
  throw new Error('Research did not finish after 4 rounds');
}

Deno.serve(async (req) => {
  if (!(await getCaller(req)).isAdmin) return json({ error: 'Not allowed.' }, 401);
  const preview = Boolean((await req.json().catch(() => ({})))?.preview);
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  try {
    const { data: last } = await supabase.from('growth_reports').select('report, created_at')
      .eq('mode', 'competitors').order('created_at', { ascending: false }).limit(1).maybeSingle();
    const today = new Date().toISOString().slice(0, 10);
    const report = await research(
      `Today is ${today}. Run this week's competitor check.\n\n${last ? `Last report (${last.created_at.slice(0, 10)}):\n${last.report}` : 'No earlier report.'}`,
    );
    const title = `Competitor watch: ${today}`;
    if (preview) return json({ success: true, preview, title, report });

    await supabase.from('growth_reports').insert({ mode: 'competitors', numbers: {}, report });
    const sent = await new EmailService().sendEmail({ kind: 'internal', to: OWNER, subject: title, html: reportHtml(title, report) });
    console.log('competitor_watch', { emailed: sent.success, error: sent.error });
    return json({ success: true, emailed: sent.success, error: sent.error });
  } catch (e) {
    console.error('competitor_watch_failed', String(e));
    return json({ error: String(e) }, 500);
  }
});
