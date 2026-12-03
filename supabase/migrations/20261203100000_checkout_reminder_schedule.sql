-- Unpaid-checkout reminder: hourly at :50 UTC from 03:50 to 14:50 UTC
-- (09:20 to 20:20 IST), approved by Karthik on 2026-12-03 after reviewing the email.
select cron.unschedule('checkout-reminder-email') where exists (select 1 from cron.job where jobname = 'checkout-reminder-email');
select cron.schedule(
  'checkout-reminder-email',
  '50 3-14 * * *',
  $$
  select net.http_post(
    url := 'https://rixmudvtbfkjpwjoefon.supabase.co/functions/v1/send-checkout-reminder',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'check_jobs_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 150000
  ) as request_id;
  $$
);
