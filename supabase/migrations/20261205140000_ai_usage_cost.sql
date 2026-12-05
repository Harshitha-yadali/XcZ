-- Real AI cost per call (ai-proxy logUsage), so the finance and CEO crews can
-- price offers above cost. Approved by Karthik on 2026-12-05.

CREATE TABLE IF NOT EXISTS public.ai_usage (
  id bigserial PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  user_id uuid NULL,
  model text NOT NULL,
  input_tokens int,
  output_tokens int,
  cost_usd numeric(12, 6)
);
CREATE INDEX IF NOT EXISTS ai_usage_created_idx ON public.ai_usage (created_at);
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
-- No policies: only the service role reads or writes.

-- growth_numbers now also reports AI spend for the period.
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
      WHERE final_amount > 0 AND created_at >= p_from AND created_at < p_to),
    'ai', (
      SELECT jsonb_build_object(
        'calls', coalesce(sum(n), 0),
        'cost_usd', coalesce(sum(cost), 0),
        'unpriced_calls', coalesce(sum(unpriced), 0),
        'by_model', coalesce(jsonb_object_agg(model, cost), '{}'::jsonb))
      FROM (
        SELECT model, round(coalesce(sum(cost_usd), 0), 4) AS cost, count(*) AS n,
               count(*) FILTER (WHERE cost_usd IS NULL) AS unpriced
        FROM public.ai_usage
        WHERE created_at >= p_from AND created_at < p_to
        GROUP BY model
      ) m)
  );
$$;
