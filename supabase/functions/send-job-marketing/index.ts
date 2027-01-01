// Daily job marketing email. Called by pg_cron (job-marketing-email) every
// 10 minutes from 08:30 to 14:20 IST; sends up to 30 a run through the
// Hostinger mailbox, everyone in turn (next_marketing_recipients). claim_mail_send holds the daily limit.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { EmailService } from '../_shared/emailService.ts';
import { getCaller } from '../_shared/auth.ts';
import { istDate } from '../_shared/mailPolicy.ts';
import { canAutoApply } from '../_shared/applyForm.ts';
import { findCompanyLogo } from '../_shared/companyLogo.ts';
import { isYearEnd, marketingHtml, marketingSubject, unsubscribeToken, yearEndSubject, type MarketingJob } from '../_shared/marketingEmail.ts';

const PER_RUN = 30;
const MIN_JOBS = 3;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (!(await getCaller(req)).isService) return json({ error: 'Not allowed.' }, 401);

  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, serviceKey);

  // Today in India, as a UTC timestamp.
  const ist = new Date(Date.now() + 5.5 * 3600_000);

  // Newest open jobs of the last week, Auto Apply-ready ones first.
  const { data: jobs, error: jobsError } = await supabase
    .from('job_listings')
    .select('id, company_name, role_title, location_city, location_type, experience_required, package_amount, apply_check, application_link, company_logo_url, company_logo, created_at')
    .eq('is_active', true)
    .gte('created_at', new Date(Date.now() - 7 * 86400_000).toISOString())
    .order('created_at', { ascending: false })
    .limit(30);
  if (jobsError) return json({ error: jobsError.message }, 500);
  // The badge promises that we send the application, so it follows the same rule
  // as the site: a supported hiring system, test-filled, and the runner working.
  const { data: runnerUp } = await supabase.rpc('apply_worker_alive');
  const top = (jobs ?? [])
    .map((job) => ({
      ...job,
      apply_check: runnerUp === true && canAutoApply(job.application_link || '') ? job.apply_check : null,
    }))
    .sort((a, b) => Number(b.apply_check === 'works') - Number(a.apply_check === 'works'))
    .slice(0, 5);
  if (top.length < MIN_JOBS) return json({ success: true, skipped: `only ${top.length} new jobs` });

  const { data: users, error: usersError } = await supabase.rpc('next_marketing_recipients', { p_limit: PER_RUN });
  if (usersError) return json({ error: usersError.message }, 500);

  // One lookup per job for the whole run; every reader gets the same five jobs.
  const picked: MarketingJob[] = await Promise.all(top.map(async (job) => ({ ...job, logo: await findCompanyLogo(job) })));

  const dayIndex = Math.floor(ist.getTime() / 86400_000);
  const mailer = new EmailService();
  let sent = 0;
  let stopped: string | undefined;
  const failed: string[] = [];
  for (const u of users ?? []) {
    const t = await unsubscribeToken(u.user_id, serviceKey);
    const q = `u=${u.user_id}&t=${t}`;
    const now = Date.now();
    const result = await mailer.sendEmail({
      kind: 'bulk', list: 'marketing', userId: u.user_id, key: `marketing:${u.user_id}:${istDate()}`,
      to: u.email,
      subject: isYearEnd(now) ? yearEndSubject(u.full_name, now) : marketingSubject(picked, u.full_name, dayIndex),
      html: marketingHtml({ jobs: picked, name: u.full_name, unsubscribeUrl: `https://primoboostai.in/unsubscribe?${q}`, dayIndex, yearEndAt: isYearEnd(now) ? now : undefined }),
    });
    if (result.stop) { stopped = result.reason; break; }
    if (result.success) {
      if (!result.duplicate) sent++;
      const { data: row } = await supabase.from('marketing_emails').select('sent_count').eq('user_id', u.user_id).maybeSingle();
      const { error } = await supabase.from('marketing_emails').upsert({
        user_id: u.user_id,
        last_sent_at: new Date().toISOString(),
        sent_count: (row?.sent_count ?? 0) + 1,
      });
      if (error) console.error('job_marketing_record_failed', u.user_id, error.message);
    } else failed.push(`${u.user_id}: ${result.reason}`);
    // Hostinger throttles bursts; keep it gentle.
    await new Promise((r) => setTimeout(r, 1000));
  }
  console.log('job_marketing', { sent, failed: failed.length, stopped });
  return json({ success: true, sent, failed, stopped });
});
