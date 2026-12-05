-- QA crew: daily check that everything scheduled actually works (08:00 IST).
-- Approved by Karthik on 2026-12-05 ("oka crew undali mana tools working not properly").

CREATE OR REPLACE FUNCTION public.qa_state(p_objects text[])
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  missing text[] := '{}';
  o text;
BEGIN
  FOREACH o IN ARRAY p_objects LOOP
    IF (o LIKE '%(%' AND to_regprocedure(o) IS NULL) OR (o NOT LIKE '%(%' AND to_regclass(o) IS NULL) THEN
      missing := missing || o;
    END IF;
  END LOOP;
  RETURN jsonb_build_object(
    'crons', coalesce((SELECT jsonb_agg(jobname) FROM cron.job WHERE active), '[]'::jsonb),
    'missing_objects', to_jsonb(missing),
    'http_errors', coalesce((
      SELECT jsonb_agg(jsonb_build_object('status', status_code, 'body', body, 'n', n))
      FROM (SELECT status_code, left(coalesce(content, error_msg, ''), 160) AS body, count(*) AS n
            FROM net._http_response
            WHERE created > now() - interval '24 hours' AND (status_code IS NULL OR status_code >= 400)
            GROUP BY 1, 2) e), '[]'::jsonb),
    'instagram_stuck', (SELECT count(*) FROM public.instagram_job_posts
                        WHERE status = 'pending_render' AND created_at < now() - interval '6 hours'),
    'last_reports', coalesce((SELECT jsonb_object_agg(mode, last) FROM
                     (SELECT mode, max(created_at) AS last FROM public.growth_reports GROUP BY mode) r), '{}'::jsonb),
    'funnel', coalesce((SELECT jsonb_object_agg(event, people) FROM
                (SELECT event, count(DISTINCT coalesce(user_id::text, anon_id)) AS people FROM public.funnel_events
                 WHERE created_at > now() - interval '24 hours' GROUP BY event) f), '{}'::jsonb)
  );
END;
$$;
REVOKE ALL ON FUNCTION public.qa_state(text[]) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.qa_state(text[]) TO service_role;

select cron.unschedule('qa-crew') where exists (select 1 from cron.job where jobname = 'qa-crew');
select cron.schedule(
  'qa-crew',
  '30 2 * * *',
  $$
  select net.http_post(
    url := 'https://rixmudvtbfkjpwjoefon.supabase.co/functions/v1/qa-crew',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'check_jobs_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  ) as request_id;
  $$
);
