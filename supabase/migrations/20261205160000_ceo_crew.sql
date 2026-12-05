-- CEO crew: weekly decisions (Monday 10:30 IST). Its offers live here; the site and
-- create-order read the live one through active_offer(). Approved by Karthik on 2026-12-05
-- ("Safety rules lopala auto"; rules are enforced in _shared/ceoCrew.ts and below).

CREATE TABLE IF NOT EXISTS public.offers (
  id bigserial PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  name text NOT NULL,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  prices jsonb NOT NULL,
  reason text,
  CHECK (ends_at > starts_at AND ends_at <= starts_at + interval '7 days')
);
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
-- No policies: only the service role writes; everyone reads the live one below.

CREATE OR REPLACE FUNCTION public.active_offer()
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT jsonb_build_object('name', name, 'ends_at', ends_at, 'prices', prices)
  FROM public.offers
  WHERE starts_at <= now() AND ends_at > now()
  ORDER BY starts_at DESC
  LIMIT 1;
$$;
GRANT EXECUTE ON FUNCTION public.active_offer() TO anon, authenticated, service_role;

ALTER TABLE public.growth_reports DROP CONSTRAINT IF EXISTS growth_reports_mode_check;
ALTER TABLE public.growth_reports ADD CONSTRAINT growth_reports_mode_check
  CHECK (mode IN ('daily', 'weekly', 'competitors', 'health', 'ceo'));

select cron.unschedule('ceo-crew') where exists (select 1 from cron.job where jobname = 'ceo-crew');
select cron.schedule(
  'ceo-crew',
  '0 5 * * 1',
  $$
  select net.http_post(
    url := 'https://rixmudvtbfkjpwjoefon.supabase.co/functions/v1/ceo-crew',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'check_jobs_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 300000
  ) as request_id;
  $$
);
