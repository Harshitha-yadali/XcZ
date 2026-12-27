// Reminds people who opened checkout but didn't pay (1–24 h ago), once per person
// per 3 days, never after an unsubscribe. Called hourly 09:00–21:00 IST by pg_cron
// (checkout-reminder-email). POST {"preview": true} renders the due emails without
// sending or recording anything, for review.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { EmailService } from '../_shared/emailService.ts';
import { getCaller } from '../_shared/auth.ts';
import { unsubscribeToken } from '../_shared/marketingEmail.ts';
import { applyLiveOffer, OFFERS_ON } from '../_shared/paymentCatalog.ts';
import { describeOrder, reminderHtml, reminderSubject } from '../_shared/checkoutReminder.ts';

const PER_RUN = 20;
const PROXY = 'https://red-sky-a122.harshithayadali30.workers.dev';
const REPLY_TO = 'primoboostai@gmail.com'; // the support address the site shows

/** The order at Razorpay: its notes say what was being bought, its status whether it was paid after all. */
async function razorpayOrder(orderId: string | null) {
  if (!orderId) return null;
  const auth = btoa(`${Deno.env.get('RAZORPAY_KEY_ID')}:${Deno.env.get('RAZORPAY_KEY_SECRET')}`);
  try {
    const res = await fetch(`https://api.razorpay.com/v1/orders/${orderId}`, { headers: { Authorization: `Basic ${auth}` } });
    return res.ok ? await res.json() : null;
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
  const { data: orders } = await supabase.from('payment_transactions').select('id, order_id')
    .in('id', (due ?? []).map((r: { transaction_id: string }) => r.transaction_id));

  const mailer = new EmailService();
  const out: unknown[] = [];
  let sent = 0;
  for (const row of due ?? []) {
    const rupees = Math.round(Number(row.final_amount) / 100);
    const atRazorpay = await razorpayOrder(orders?.find((o) => o.id === row.transaction_id)?.order_id ?? null);
    if (atRazorpay?.status === 'paid') { // they paid; never ask them to pay again
      console.error('checkout_reminder_paid_order', row.transaction_id);
      continue;
    }
    const order = describeOrder(atRazorpay?.notes, rupees);
    const t = await unsubscribeToken(row.user_id, serviceKey);
    const q = `u=${row.user_id}&t=${t}`;
    const mail = {
      to: row.email,
      subject: reminderSubject(order),
      html: reminderHtml({ name: row.full_name, order, unsubscribeUrl: `https://primoboostai.in/unsubscribe?${q}` }),
      unsubscribeUrl: `${PROXY}/functions/v1/marketing-unsubscribe?${q}`,
      replyTo: REPLY_TO,
    };
    if (preview) { out.push({ subject: mail.subject, html: mail.html }); continue; }

    let result = await mailer.sendEmail(mail);
    if (!result.success && /close_notify|end of file|ECONNRESET|socket|timeout/i.test(result.error ?? '')) {
      await new Promise((r) => setTimeout(r, 3000));
      result = await mailer.sendEmail(mail);
    }
    // Recorded either way, so one bad address can't be retried every hour.
    await supabase.from('checkout_reminders').insert({ transaction_id: row.transaction_id, user_id: row.user_id, sent: result.success });
    if (result.success) sent++;
    else out.push(`${row.transaction_id}: ${result.error}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
  console.log('checkout_reminder', { due: due?.length ?? 0, sent, preview });
  return json({ success: true, preview, due: due?.length ?? 0, sent, ...(preview ? { emails: out } : { failed: out }) });
});
