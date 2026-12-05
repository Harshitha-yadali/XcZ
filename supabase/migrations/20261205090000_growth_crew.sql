-- Growth crew: daily 09:00 IST note, Mondays the weekly marketing + finance
-- meeting, emailed to the owner (supabase/functions/growth-crew). Approved by
-- Karthik on 2026-12-05 ("daily short + weekly full", social media later).

CREATE TABLE IF NOT EXISTS public.growth_reports (
  id bigserial PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  mode text NOT NULL CHECK (mode IN ('daily', 'weekly')),
  numbers jsonb NOT NULL,
  report text NOT NULL
);
ALTER TABLE public.growth_reports ENABLE ROW LEVEL SECURITY;
-- No policies: only the service role reads or writes.

-- Funnel (unique people per event, counted like funnel_report) and paid orders
-- (final_amount is paise; free grants with final_amount 0 are left out).
CREATE OR REPLACE FUNCTION public.growth_numbers(p_from timestamptz, p_to timestamptz)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object(
    'funnel', coalesce((
      SELECT jsonb_object_agg(event, people) FROM (
        SELECT event, count(DISTINCT coalesce(user_id::text, anon_id)) AS people
        FROM public.funnel_events
        WHERE created_at >= p_from AND created_at < p_to
        GROUP BY event
      ) f), '{}'::jsonb),
    'payments', (
      SELECT jsonb_build_object(
        'started', count(*),
        'paid', count(*) FILTER (WHERE status = 'success'),
        'failed', count(*) FILTER (WHERE status = 'failed'),
        'revenue_inr', coalesce(sum(final_amount) FILTER (WHERE status = 'success'), 0) / 100.0)
      FROM public.payment_transactions
      WHERE final_amount > 0 AND created_at >= p_from AND created_at < p_to)
  );
$$;
REVOKE ALL ON FUNCTION public.growth_numbers(timestamptz, timestamptz) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.growth_numbers(timestamptz, timestamptz) TO service_role;

-- 03:30 UTC = 09:00 IST, every day. The function picks weekly on Mondays.
select cron.unschedule('growth-crew') where exists (select 1 from cron.job where jobname = 'growth-crew');
select cron.schedule(
  'growth-crew',
  '30 3 * * *',
  $$
  select net.http_post(
    url := 'https://rixmudvtbfkjpwjoefon.supabase.co/functions/v1/growth-crew',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'check_jobs_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 300000
  ) as request_id;
  $$
);
