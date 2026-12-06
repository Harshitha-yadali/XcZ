-- Jobs crew: daily 06:30 IST, Claude finds fresh fresher, internship and experienced
-- openings on company career sites and jobs-crew lists the new ones (asked for by Karthik
-- on 2026-12-05: "create a crew for uploading jobs daily ... internship and experience").
-- Its daily summary is kept in growth_reports (mode 'jobs') so the QA crew sees it run.

-- When a posting gives no pay, the crew's estimate goes here, labelled "(estimated)", and is
-- shown only on the job page; package_amount (emails, Google job data) stays real pay only.
ALTER TABLE public.job_listings ADD COLUMN IF NOT EXISTS salary_estimate text;

ALTER TABLE public.growth_reports DROP CONSTRAINT IF EXISTS growth_reports_mode_check;
ALTER TABLE public.growth_reports ADD CONSTRAINT growth_reports_mode_check
  CHECK (mode IN ('daily', 'weekly', 'competitors', 'health', 'ceo', 'jobs'));

select cron.unschedule('jobs-crew') where exists (select 1 from cron.job where jobname = 'jobs-crew');
select cron.schedule(
  'jobs-crew',
  '0 1 * * *',
  $$
  select net.http_post(
    url := 'https://rixmudvtbfkjpwjoefon.supabase.co/functions/v1/jobs-crew',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'check_jobs_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 400000
  ) as request_id;
  $$
);
