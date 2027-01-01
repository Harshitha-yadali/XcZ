// Support crew (chatbot "Report a problem"): opens a ticket for a signed-in customer,
// re-checks their unpaid-looking Razorpay orders (credits a payment Razorpay captured but
// we missed, the same idempotent path as the webhook), then Doctor (Claude) reads their
// account facts and answers. Our-side problems email the owner; code bugs go to the
// auto-fix workflow, which never auto-merges a customer-sourced fix.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { EmailService } from '../_shared/emailService.ts';
import { getCaller } from '../_shared/auth.ts';
import { fulfillPaymentOrder } from '../_shared/paymentFulfillment.ts';
import { DAILY_TICKET_LIMIT, DOCTOR_SYSTEM, parseDoctor, scrub } from '../_shared/supportCrew.ts';

const OWNER = 'primoboostai@gmail.com';
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Pending orders of the last 7 days that Razorpay says were captured: credit them. */
async function recoverPayments(supabase: ReturnType<typeof createClient>, userId: string): Promise<string[]> {
  const id = Deno.env.get('RAZORPAY_KEY_ID'), secret = Deno.env.get('RAZORPAY_KEY_SECRET');
  if (!id || !secret) return [];
  const auth = { Authorization: `Basic ${btoa(`${id}:${secret}`)}` };
  const { data: pending } = await supabase.from('payment_transactions').select('id, order_id, final_amount')
    .eq('user_id', userId).eq('status', 'pending').not('order_id', 'is', null)
    .gte('created_at', new Date(Date.now() - 7 * 86400_000).toISOString()).limit(5);
  const recovered: string[] = [];
  for (const tx of pending ?? []) {
    const pays = await fetch(`https://api.razorpay.com/v1/orders/${tx.order_id}/payments`, { headers: auth }).then((r) => r.ok ? r.json() : null);
    const captured = pays?.items?.find((p: { status: string }) => p.status === 'captured');
    if (!captured) continue;
    const order = await fetch(`https://api.razorpay.com/v1/orders/${tx.order_id}`, { headers: auth }).then((r) => r.ok ? r.json() : null);
    if (!order) continue;
    await fulfillPaymentOrder({ supabase, userId, transactionId: tx.id, razorpayOrderId: tx.order_id, razorpayPaymentId: captured.id, orderData: order });
    recovered.push(`₹${Number(tx.final_amount) / 100} order ${tx.order_id}`);
  }
  return recovered;
}

async function askDoctor(prompt: string): Promise<string> {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': Deno.env.get('ANTHROPIC_API_KEY') || '', 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({ model: 'claude-sonnet-5-5', max_tokens: 1500, system: DOCTOR_SYSTEM, messages: [{ role: 'user', content: prompt }] }),
  });
  const body = await res.json();
  if (!res.ok) throw new Error(`Claude ${res.status}: ${body?.error?.message ?? 'failed'}`);
  return (body.content as { type: string; text?: string }[]).filter((b) => b.type === 'text').map((b) => b.text).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  const { user } = await getCaller(req);
  if (!user) return json({ error: 'Please sign in so we can check your account, or email primoboostai@gmail.com.' }, 401);
  const { message, chat } = await req.json().catch(() => ({}));
  const text = String(message ?? '').trim().slice(0, 2000);
  if (text.length < 3) return json({ error: 'Please describe the problem.' }, 400);

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const dayAgo = new Date(Date.now() - 86400_000).toISOString();
  const { count } = await supabase.from('support_tickets').select('id', { count: 'exact', head: true }).eq('user_id', user.id).gte('created_at', dayAgo);
  if ((count ?? 0) >= DAILY_TICKET_LIMIT) return json({ error: 'You have several open tickets today. We will reply by email; for anything urgent write to primoboostai@gmail.com.' }, 429);

  const history = Array.isArray(chat) ? chat.slice(-6).map((t: { role?: string; content?: string }) => ({ role: String(t.role), content: String(t.content ?? '').slice(0, 500) })) : [];
  const { data: ticket, error } = await supabase.from('support_tickets')
    .insert({ user_id: user.id, email: user.email, message: text, chat: history }).select('id').single();
  if (error) return json({ error: 'Could not open a ticket. Please email primoboostai@gmail.com.' }, 500);

  try {
    const recovered = await recoverPayments(supabase, user.id).catch((e) => { console.error('support_recover_failed', String(e)); return []; });
    const [payments, credits, events, health] = await Promise.all([
      supabase.from('payment_transactions').select('created_at, status, final_amount, order_id, payment_id').eq('user_id', user.id).order('created_at', { ascending: false }).limit(10),
      supabase.from('user_addon_credits').select('quantity_purchased, quantity_remaining, optimization_tier, addon_types(type_key)').eq('user_id', user.id).gt('quantity_remaining', 0),
      supabase.from('funnel_events').select('created_at, event, meta').eq('user_id', user.id).order('created_at', { ascending: false }).limit(30),
      supabase.from('growth_reports').select('report').eq('mode', 'health').gte('created_at', dayAgo).limit(1).maybeSingle(),
    ]);
    const facts = [
      `Today: ${new Date().toISOString()}. Account created ${user.created_at}, email ${user.email_confirmed_at ? 'confirmed' : 'NOT confirmed'}.`,
      recovered.length ? `Just fixed: Razorpay had captured ${recovered.join(', ')} but we had not credited it; credits are now added.` : 'Razorpay re-check: no captured payment was missing credits.',
      `Payments, newest first (amount in paise): ${JSON.stringify(payments.data ?? [])}`,
      `Credits left: ${JSON.stringify(credits.data ?? [])}`,
      `Their last site actions, newest first: ${JSON.stringify(events.data ?? [])}`,
      `Site health in the last 24h: ${health.data?.report ?? 'no problems found'}`,
    ].join('\n\n');
    const chatText = history.map((t) => `${t.role}: ${t.content}`).join('\n');
    const v = parseDoctor(await askDoctor(`Customer's message:\n${text}\n\nEarlier chat:\n${chatText || 'none'}\n\nAccount facts:\n${facts}`));

    const status = recovered.length ? 'fixed' : v.side === 'customer' ? 'answered' : 'escalated';
    let dispatched = false;
    const gh = Deno.env.get('GITHUB_DISPATCH_TOKEN');
    if (v.side === 'ours' && v.bug && gh) {
      const res = await fetch('https://api.github.com/repos/Harshitha-yadali/XcZ/dispatches', {
        method: 'POST',
        headers: { Authorization: `Bearer ${gh}`, Accept: 'application/vnd.github+json', 'User-Agent': 'primoboost-support' },
        body: JSON.stringify({ event_type: 'site-problem', client_payload: { key: `support ticket ${ticket.id}`, problems: `- ${scrub(v.bug)}`, source: 'support' } }),
      });
      dispatched = res.ok;
    }
    await supabase.from('support_tickets').update({ status, side: v.side, diagnosis: v.diagnosis, reply: v.reply, updated_at: new Date().toISOString() }).eq('id', ticket.id);

    const mail = new EmailService();
    await mail.sendEmail({
      key: `ticket:${ticket.id}`, to: user.email!, subject: `PrimoBoost support ticket #${ticket.id}`,
      html: `<div style="font-family:Arial,sans-serif;font-size:14px;line-height:1.5;max-width:600px"><p>We got your message:</p><blockquote style="color:#555">${esc(text)}</blockquote><p style="white-space:pre-wrap">${esc(v.reply)}</p><p style="color:#888;font-size:12px">Ticket #${ticket.id}. Reply to primoboostai@gmail.com if you need more help.</p></div>`,
    });
    if (status !== 'answered') {
      await mail.sendEmail({
        kind: 'internal', key: `ticket:${ticket.id}:owner`, to: OWNER, subject: `Support #${ticket.id} (${status}, ${v.side} side): ${text.slice(0, 50)}`,
        html: `<div style="font-family:Arial,sans-serif;font-size:14px;white-space:pre-wrap">Customer: ${esc(user.email ?? '')}\n\nMessage:\n${esc(text)}\n\nDoctor's diagnosis:\n${esc(v.diagnosis)}\n\nReply sent:\n${esc(v.reply)}${recovered.length ? `\n\nAuto-fixed: ${esc(recovered.join(', '))}` : ''}${v.bug ? `\n\nBug: ${esc(v.bug)}\nAuto-fix PR: ${dispatched ? 'started (waits for your merge)' : 'not started'}` : ''}</div>`,
      });
    }
    console.log('support_ticket', { id: ticket.id, status, side: v.side, recovered: recovered.length, dispatched });
    return json({ ticket: ticket.id, status, reply: v.reply });
  } catch (e) {
    console.error('support_ticket_failed', ticket.id, String(e));
    await supabase.from('support_tickets').update({ status: 'escalated', diagnosis: `Doctor failed: ${String(e).slice(0, 300)}` }).eq('id', ticket.id);
    await new EmailService().sendEmail({ kind: 'internal', key: `ticket:${ticket.id}:owner`, to: OWNER, subject: `Support #${ticket.id} needs you (Doctor failed)`, html: `<pre>${esc(user.email ?? '')}\n\n${esc(text)}</pre>` });
    return json({ ticket: ticket.id, status: 'escalated', reply: 'Thanks, your ticket is open. The founder will check your account and reply by email.' });
  }
});
