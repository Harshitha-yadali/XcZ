-- Sales crew: daily 09:30 IST email to the owner on yesterday's sales: what sold, who
-- dropped at checkout, and whether the checkout reminder email won any of them back
-- (supabase/functions/sales-crew). Advice only. Asked for by Karthik on 2026-12-08.

ALTER TABLE public.growth_reports DROP CONSTRAINT IF EXISTS growth_reports_mode_check;
ALTER TABLE public.growth_reports ADD CONSTRAINT growth_reports_mode_check
  CHECK (mode IN ('daily', 'weekly', 'competitors', 'health', 'ceo', 'jobs', 'sales'));

-- Paid orders only (final_amount > 0, in paise). Product = plan, else webinar/session type.
CREATE OR REPLACE FUNCTION public.sales_numbers(p_from timestamptz, p_to timestamptz)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH o AS (
    -- Read through to_jsonb: metadata/purchase_type may be missing on live (create-order retries without them).
    SELECT pt.*, coalesce(to_jsonb(pt)->>'plan_id', to_jsonb(pt)->'metadata'->>'type',
                          to_jsonb(pt)->>'purchase_type', 'other') AS product
    FROM payment_transactions pt
    WHERE pt.final_amount > 0 AND pt.created_at >= p_from AND pt.created_at < p_to
  ), buyers AS (
    SELECT DISTINCT user_id FROM o WHERE status = 'success'
  ), lost AS (
    -- Opened checkout in the period, paid nothing in the period or since.
    SELECT DISTINCT ON (o.user_id) o.user_id, o.final_amount
    FROM o
    WHERE NOT EXISTS (SELECT 1 FROM payment_transactions s
                      WHERE s.user_id = o.user_id AND s.status = 'success' AND s.created_at >= p_from)
    ORDER BY o.user_id, o.created_at DESC
  ), rem AS (
    SELECT r.user_id, r.sent_at,
           EXISTS (SELECT 1 FROM payment_transactions s
                   WHERE s.user_id = r.user_id AND s.status = 'success' AND s.final_amount > 0
                     AND s.created_at > r.sent_at AND s.created_at < r.sent_at + interval '3 days') AS won
    FROM checkout_reminders r
    WHERE r.sent_at >= p_from AND r.sent_at < p_to
  )
  SELECT jsonb_build_object(
    'products', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
        'product', product, 'orders', n, 'paid', paid, 'revenue_inr', rev) ORDER BY rev DESC, n DESC)
      FROM (SELECT product, count(*) AS n, count(*) FILTER (WHERE status = 'success') AS paid,
                   coalesce(sum(final_amount) FILTER (WHERE status = 'success'), 0) / 100.0 AS rev
            FROM o GROUP BY product) p), '[]'::jsonb),
    'buyers', (SELECT count(*) FROM buyers),
    'repeat_buyers', (SELECT count(*) FROM buyers b WHERE EXISTS (
                        SELECT 1 FROM payment_transactions s
                        WHERE s.user_id = b.user_id AND s.status = 'success' AND s.final_amount > 0 AND s.created_at < p_from)),
    'lost_people', (SELECT count(*) FROM lost),
    'lost_value_inr', (SELECT coalesce(sum(final_amount), 0) / 100.0 FROM lost),
    'reminders_sent', (SELECT count(*) FROM rem),
    'reminders_won', (SELECT count(*) FROM rem WHERE won),
    'coupons', coalesce((
      SELECT jsonb_object_agg(coupon_code, n)
      FROM (SELECT coupon_code, count(*) AS n FROM o
            WHERE status = 'success' AND coupon_code IS NOT NULL AND coupon_code <> '' GROUP BY 1) c), '{}'::jsonb)
  );
$$;
REVOKE ALL ON FUNCTION public.sales_numbers(timestamptz, timestamptz) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.sales_numbers(timestamptz, timestamptz) TO service_role;

-- 04:00 UTC = 09:30 IST, every day (after the growth crew's 09:00 note).
select cron.unschedule('sales-crew') where exists (select 1 from cron.job where jobname = 'sales-crew');
select cron.schedule(
  'sales-crew',
  '0 4 * * *',
  $$
  select net.http_post(
    url := 'https://rixmudvtbfkjpwjoefon.supabase.co/functions/v1/sales-crew',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'check_jobs_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  ) as request_id;
  $$
);
