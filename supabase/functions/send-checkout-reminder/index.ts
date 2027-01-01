// Reminds people who opened checkout but didn't pay (1–24 h ago), once per person
// per 3 days, never after an unsubscribe, and only when Razorpay confirms nothing was paid. Called hourly 09:00–21:00 IST by pg_cron
// (checkout-reminder-email). POST {"preview": true} renders the due emails without
// sending or recording anything, for review.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { EmailService } from '../_shared/emailService.ts';
import { getCaller } from '../_shared/auth.ts';
import { unsubscribeToken } from '../_shared/marketingEmail.ts';
import { applyLiveOffer, OFFERS_ON } from '../_shared/paymentCatalog.ts';
import { isFinal } from '../_shared/mailPolicy.ts';
import { describeOrder, orderLooksPaid, reminderHtml, reminderSubject } from '../_shared/checkoutReminder.ts';

const PER_RUN = 20;
const REPLY_TO = 'primoboostai@gmail.com'; // the support address the site shows

/** The order at Razorpay: its notes say what was being bought. Null when Razorpay did not answer. */
async function razorpayOrder(orderId: string) {
  const auth = btoa(`${Deno.env.get('RAZORPAY_KEY_ID')}:${Deno.env.get('RAZORPAY_KEY_SECRET')}`);
  const get = async (path: string) => {
    const res = await fetch(`https://api.razorpay.com/v1/orders/${path}`, { headers: { Authorization: `Basic ${auth}` }, signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`Razorpay ${res.status}`);
    return await res.json();
  };
  try {
    const [order, payments] = await Promise.all([get(orderId), get(`${orderId}/payments`)]);
    return { notes: order.notes, paid: orderLooksPaid(order, payments) };
  } catch { return null; }
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (!(await getCaller(req)).isService) return json({ error: 'Not allowed.' }, 401);
  const preview = Boolean((await req.json().catch(() => ({})))?.preview);

  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey);
  const { data: due, error } = await supabase.rpc('due_checkout_reminders', { p_limit: PER_RUN });
  if (error) return json({ error: error.message }, 500);

  const { data: liveOffer } = await supabase.rpc('active_offer');
  applyLiveOffer(OFFERS_ON ? liveOffer ?? null : null);
  // Every open order of these people, not only the one we would write about: an earlier one may be the one they paid.
  const { data: orders, error: ordersError } = await supabase.from('payment_transactions').select('id, user_id, order_id')
    .in('user_id', (due ?? []).map((r: { user_id: string }) => r.user_id)).eq('status', 'pending')
    .gte('created_at', new Date(Date.now() - 48 * 3600_000).toISOString());
  if (ordersError) return json({ error: ordersError.message }, 500);

  const mailer = new EmailService();
  const out: unknown[] = [];
  let sent = 0;
  let stopped: string | undefined;
  for (const row of due ?? []) {
    const rupees = Math.round(Number(row.final_amount) / 100);
    const theirs = (orders as { id: string; user_id: string; order_id: string | null }[]).filter((o) => o.user_id === row.user_id && o.order_id?.startsWith('order_'));
    const states = await Promise.all(theirs.map(async (o) => ({ id: o.id, at: await razorpayOrder(o.order_id!) })));
    const atRazorpay = states.find((s) => s.id === row.transaction_id)?.at;
    if (states.some((s) => s.at?.paid)) { // they paid; never ask them to pay again
      console.error('checkout_reminder_paid_order', row.transaction_id);
      continue;
    }
    if (!atRazorpay || states.some((s) => !s.at)) { // cannot tell, so do not ask; the next run looks again
      console.warn('checkout_reminder_unverified', row.transaction_id);
      continue;
    }
    const order = describeOrder(atRazorpay.notes, rupees);
    const t = await unsubscribeToken(row.user_id, serviceKey);
    const q = `u=${row.user_id}&t=${t}`;
    const mail = {
      kind: 'bulk' as const, list: 'marketing' as const, userId: row.user_id, key: `checkout:${row.transaction_id}`,
      to: row.email,
      subject: reminderSubject(order),
      html: reminderHtml({ name: row.full_name, order, unsubscribeUrl: `https://primoboostai.in/unsubscribe?${q}` }),
      replyTo: REPLY_TO,
    };
    if (preview) { out.push({ subject: mail.subject, html: mail.html }); continue; }

    // They may have paid while this run was going.
    const { data: unpaid } = await supabase.rpc('checkout_still_unpaid', { p_transaction_id: row.transaction_id });
    if (unpaid !== true) continue;

    const result = await mailer.sendEmail(mail);
    if (result.stop) { stopped = result.reason; break; }
    // Recorded once it is settled; a temporary failure is tried again by a later run.
    if (result.success || isFinal(result.reason)) {
      const { error: recordError } = await supabase.from('checkout_reminders')
        .insert({ transaction_id: row.transaction_id, user_id: row.user_id, sent: result.success });
      if (recordError) console.error('checkout_reminder_record_failed', row.transaction_id, recordError.message);
    }
    if (result.success) sent += result.duplicate ? 0 : 1;
    else out.push(`${row.transaction_id}: ${result.reason}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
  console.log('checkout_reminder', { due: due?.length ?? 0, sent, preview, stopped });
  return json({ success: true, preview, due: due?.length ?? 0, sent, stopped, ...(preview ? { emails: out } : { failed: out }) });
});
