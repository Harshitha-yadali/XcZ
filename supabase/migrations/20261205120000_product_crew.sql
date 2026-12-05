-- Product crew: weekly competitor watch (Monday 09:15 IST) and hourly site
-- health alerts, emailed to the owner. Approved by Karthik on 2026-12-05.
-- Reports share growth_reports with the growth crew.

ALTER TABLE public.growth_reports DROP CONSTRAINT IF EXISTS growth_reports_mode_check;
ALTER TABLE public.growth_reports ADD CONSTRAINT growth_reports_mode_check
  CHECK (mode IN ('daily', 'weekly', 'competitors', 'health'));

select cron.unschedule('competitor-watch') where exists (select 1 from cron.job where jobname = 'competitor-watch');
select cron.schedule(
  'competitor-watch',
  '45 3 * * 1',
  $$
  select net.http_post(
    url := 'https://rixmudvtbfkjpwjoefon.supabase.co/functions/v1/competitor-watch',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'check_jobs_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 300000
  ) as request_id;
  $$
);

select cron.unschedule('site-health') where exists (select 1 from cron.job where jobname = 'site-health');
select cron.schedule(
  'site-health',
  '15 * * * *',
  $$
  select net.http_post(
    url := 'https://rixmudvtbfkjpwjoefon.supabase.co/functions/v1/site-health',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'check_jobs_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  ) as request_id;
  $$
);
