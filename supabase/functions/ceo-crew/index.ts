// CEO crew (pg_cron ceo-crew, Monday 10:30 IST, after the growth and competitor reports):
// Claude with web search reads the numbers, the crews' reports and this week's trending
// offers, then decides. A rule-passing offer goes live in the offers table; the email
// carries a Stop button. POST {"preview": true} decides without saving, emailing or going live.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { EmailService } from '../_shared/emailService.ts';
import { getCaller } from '../_shared/auth.ts';
import { factsText, planRun, reportHtml, type Numbers } from '../_shared/growthCrew.ts';
import { CEO_SYSTEM, checkOffer, DEFAULT_SALE_PAST, offerWindow, parseDecision, priceTable, RULES } from '../_shared/ceoCrew.ts';

const OWNER = 'primoboostai@gmail.com';
const USD_INR = 85;
const DAY_MS = 86400 * 1000;
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const html = (body: string) => new Response(`<!doctype html><meta name="viewport" content="width=device-width"><body style="font-family:Arial;padding:24px">${body}</body>`, { headers: { 'Content-Type': 'text/html' } });

async function sign(id: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(Deno.env.get('CHECK_JOBS_SECRET') || ''), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`stop-offer:${id}`));
  return [...new Uint8Array(mac)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** One decision turn with web search; resumes on pause_turn. */
async function decide(prompt: string): Promise<string> {
  const messages: unknown[] = [{ role: 'user', content: prompt }];
  for (let i = 0; i < 4; i++) {
    const res = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'x-api-key': Deno.env.get('ANTHROPIC_API_KEY') || '', 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
      body: JSON.stringify({
        model: 'claude-opus-5-5',
        max_tokens: 16000,
        output_config: { effort: 'medium' },
        system: CEO_SYSTEM,
        tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 15, user_location: { type: 'approximate', country: 'IN' } }],
        messages,
      }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(`Claude ${res.status}: ${body?.error?.message ?? 'request failed'}`);
    if (body.stop_reason === 'refusal') throw new Error('Claude declined');
    if (body.stop_reason === 'pause_turn') { messages.push({ role: 'assistant', content: body.content }); continue; }
    const text = (body.content as { type: string; text?: string }[]).filter((b) => b.type === 'text').map((b) => b.text).join('').trim();
    if (!text) throw new Error(`Claude returned nothing (stop: ${body.stop_reason})`);
    return text;
  }
  throw new Error('Decision did not finish after 4 rounds');
}

Deno.serve(async (req) => {
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const url = new URL(req.url);

  // Stop button from the email: GET shows a confirm page (mail scanners open links), POST stops.
  const stopId = url.searchParams.get('stop');
  if (stopId) {
    if (url.searchParams.get('sig') !== (await sign(stopId))) return html('This stop link is not valid.');
    if (req.method !== 'POST') return html(`<p>Stop offer #${stopId} now? Prices go back to regular at once.</p><form method="post"><button style="padding:10px 18px;font-size:16px">Stop the offer</button></form>`);
    const { data: row } = await supabase.from('offers').select('starts_at').eq('id', stopId).maybeSingle();
    if (!row) return html('Offer not found.');
    const now = Date.now();
    await supabase.from('offers').update({
      ends_at: new Date(now).toISOString(),
      starts_at: new Date(Math.min(Date.parse(row.starts_at), now - 1000)).toISOString(),
    }).eq('id', stopId);
    return html(`Offer #${stopId} stopped. Regular prices are back.`);
  }

  if (!(await getCaller(req)).isAdmin) return json({ error: 'Not allowed.' }, 401);
  const preview = Boolean((await req.json().catch(() => ({})))?.preview);

  try {
    const now = new Date();
    const plan = planRun(now, 'weekly');
    const [cur, prev, growth, competitors, history] = await Promise.all([
      supabase.rpc('growth_numbers', { p_from: plan.from.toISOString(), p_to: plan.to.toISOString() }),
      supabase.rpc('growth_numbers', { p_from: plan.prevFrom.toISOString(), p_to: plan.prevTo.toISOString() }),
      supabase.from('growth_reports').select('report, created_at').eq('mode', 'weekly').order('created_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('growth_reports').select('report, created_at').eq('mode', 'competitors').order('created_at', { ascending: false }).limit(1).maybeSingle(),
      supabase.from('offers').select('id, name, starts_at, ends_at, prices').order('ends_at', { ascending: false }).limit(5),
    ]);
    if (cur.error || prev.error) throw new Error(`growth_numbers: ${(cur.error ?? prev.error)!.message}`);
    const numbers = cur.data as Numbers;

    // AI cost per resume, all AI spend over people who optimized: high on purpose, so the floor is safe.
    const optimized = numbers.funnel.optimize_done ?? 0;
    const costPerResumeInr = numbers.ai?.cost_usd && optimized ? (numbers.ai.cost_usd * USD_INR) / optimized : 0;
    const last = history.data?.[0] ?? DEFAULT_SALE_PAST;
    const earliest = new Date(Math.max(now.getTime(), Date.parse(last.ends_at) + RULES.restDays * DAY_MS) + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
    const clip = (r?: { report: string; created_at: string } | null) => (r ? `(${r.created_at.slice(0, 10)})\n${r.report.slice(0, 4000)}` : 'none yet');

    const text = await decide([
      `Today is ${now.toISOString().slice(0, 10)}.`,
      factsText(plan, numbers, prev.data as Numbers, ''),
      `AI cost per resume (all AI spend ÷ people who optimized, last 7 days): ${costPerResumeInr ? `₹${costPerResumeInr.toFixed(2)}` : 'no data'}.`,
      `Offers so far (newest first): ${JSON.stringify(history.data?.length ? history.data : [{ name: 'Placement Season Sale (default)', ...DEFAULT_SALE_PAST }])}`,
      `Sale packs and price limits:\n${priceTable(costPerResumeInr)}`,
      `Rules checked in code: max ${RULES.maxDays} days; earliest start date ${earliest} (${RULES.restDays} days at regular prices after the last offer); start within 7 days of today; price below regular and not below the lowest allowed.`,
      `Latest growth meeting ${clip(growth.data)}`,
      `Latest competitor watch ${clip(competitors.data)}`,
    ].join('\n\n'));

    const { note, offer } = parseDecision(text);
    const broken = offer ? checkOffer(offer, now, last, costPerResumeInr) : [];
    let outcome = 'No offer this week.';
    let offerId: number | null = null;
    if (offer && broken.length) outcome = `Offer "${offer.name}" was BLOCKED by the safety rules: ${broken.join('; ')}. Regular prices stay.`;
    else if (offer) {
      const { starts, ends } = offerWindow(offer, now);
      const prices = Object.entries(offer.prices).map(([id, p]) => `${id.replace('jd_optimization_', '').replace('_sale', '')} ₹${p}`).join(', ');
      outcome = `Offer "${offer.name}" ${preview ? 'would go' : 'goes'} LIVE ${offer.start_date} to ${offer.end_date}: ${prices}.`;
      if (!preview) {
        const { data, error } = await supabase.from('offers').insert({
          name: offer.name, starts_at: new Date(starts).toISOString(), ends_at: new Date(ends).toISOString(), prices: offer.prices, reason: note,
        }).select('id').single();
        if (error) throw new Error(`offers insert: ${error.message}`);
        offerId = data.id;
      }
    }

    const report = `${outcome}\n\n${note}`;
    const title = `CEO crew: ${now.toISOString().slice(0, 10)}`;
    if (preview) return json({ success: true, preview, title, report, broken });

    await supabase.from('growth_reports').insert({ mode: 'ceo', numbers, report });
    const stop = offerId
      ? `<p><a href="${Deno.env.get('SUPABASE_URL')}/functions/v1/ceo-crew?stop=${offerId}&sig=${await sign(String(offerId))}" style="background:#dc2626;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">Stop this offer</a></p>`
      : '';
    const sent = await new EmailService().sendEmail({ kind: 'internal', to: OWNER, subject: title, html: reportHtml(title, report).replace('Advice only: nothing was sent, posted or changed.', 'The offer above is live if it says LIVE; everything else is advice.') + stop });
    console.log('ceo_crew', { offerId, broken, emailed: sent.success });
    return json({ success: true, offerId, broken, emailed: sent.success });
  } catch (e) {
    console.error('ceo_crew_failed', String(e));
    return json({ error: String(e) }, 500);
  }
});
