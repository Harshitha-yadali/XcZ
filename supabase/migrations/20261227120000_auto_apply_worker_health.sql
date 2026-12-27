/*
  # Auto Apply notices when its worker is down

  The worker stopped on 2026-12-15 and nothing said so for 12 days. An Auto
  Apply credit spent in that time would have bought an application that waits
  for ever.

  1. `apply_worker_health`: when the worker last asked for work. It asks every
     few seconds, so claim_auto_apply_work records it and the worker itself
     needs no change. A run plus a job check can take several minutes, hence
     the 15 minutes before it counts as down.
  2. `apply_worker_alive()`: read by the site and auto-apply-queue. While it is
     false every job is offered as Smart Apply.
  3. `rescue_waiting_auto_apply()`: every 10 minutes, hands applications stuck
     behind a dead worker to the user as Smart Apply and gives the credit back.
  4. `apply_worker_alert_due()`: true at most once a day while it is down;
     check-job-links emails the owner.
  5. Users can no longer create applications directly, or change more than the
     answers and the two status moves the site makes. Before, a signed-in user
     could insert a queued row with any address and skip the credit.
*/

CREATE TABLE IF NOT EXISTS public.apply_worker_health (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  seen_at timestamptz NOT NULL,
  alerted_at timestamptz
);
ALTER TABLE public.apply_worker_health ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.apply_worker_health FROM anon, authenticated;

-- The last sign of life before this existed: its last job check.
INSERT INTO public.apply_worker_health (seen_at)
SELECT COALESCE(max(apply_checked_at), now() - interval '1 day') FROM public.job_listings
ON CONFLICT (id) DO NOTHING;

-- Same as 20261027120000, plus the sign of life (written at most once a minute).
CREATE OR REPLACE FUNCTION public.claim_auto_apply_work(worker_id text, batch integer DEFAULT 1)
RETURNS SETOF auto_apply_applications
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO apply_worker_health AS health (seen_at) VALUES (now())
  ON CONFLICT (id) DO UPDATE SET seen_at = now(), alerted_at = NULL
  WHERE health.seen_at < now() - interval '1 minute';

  UPDATE auto_apply_applications AS application
  SET status = 'optimizing_resume',
      claimed_by = worker_id,
      claimed_at = now(),
      attempts = application.attempts + 1,
      updated_at = now()
  WHERE application.id IN (
    SELECT queued.id
    FROM auto_apply_applications AS queued
    WHERE queued.status = 'queued'
    ORDER BY queued.created_at
    LIMIT GREATEST(batch, 1)
    FOR UPDATE SKIP LOCKED
  )
  RETURNING application.*;
$$;
REVOKE ALL ON FUNCTION public.claim_auto_apply_work(text, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_auto_apply_work(text, integer) TO service_role;

CREATE OR REPLACE FUNCTION public.apply_worker_alive()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT seen_at > now() - interval '15 minutes' FROM apply_worker_health), false);
$$;
GRANT EXECUTE ON FUNCTION public.apply_worker_alive() TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.rescue_waiting_auto_apply()
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_id uuid;
  v_count integer := 0;
BEGIN
  IF public.apply_worker_alive() THEN RETURN 0; END IF;
  FOR v_id IN
    UPDATE auto_apply_applications
    SET status = 'needs_manual_action',
        error_message = 'Smart Apply: we could not send this one for you, so your credit is back. Your tailored resume is ready. Open the job, apply there with it, then press "I''ve applied".',
        updated_at = now()
    WHERE status = 'queued' AND updated_at < now() - interval '30 minutes'
    RETURNING id
  LOOP
    PERFORM public.refund_auto_apply_credit(v_id);
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;
REVOKE ALL ON FUNCTION public.rescue_waiting_auto_apply() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.rescue_waiting_auto_apply() TO service_role;

CREATE OR REPLACE FUNCTION public.apply_worker_alert_due()
RETURNS timestamptz LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE apply_worker_health SET alerted_at = now()
  WHERE seen_at < now() - interval '1 hour'
    AND (alerted_at IS NULL OR alerted_at < now() - interval '24 hours')
  RETURNING seen_at;
$$;
REVOKE ALL ON FUNCTION public.apply_worker_alert_due() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.apply_worker_alert_due() TO service_role;

SELECT cron.schedule('rescue-waiting-auto-apply', '*/10 * * * *', 'SELECT public.rescue_waiting_auto_apply()');

-- Applications are created by auto-apply-queue (service role) only.
DROP POLICY IF EXISTS "Users can create own applications" ON public.auto_apply_applications;
DROP POLICY IF EXISTS auto_apply_create_own_applications ON public.auto_apply_applications;
REVOKE INSERT, UPDATE ON public.auto_apply_applications FROM anon, authenticated;
GRANT UPDATE (status, pending_questions, login_site, error_message, given_answers, submission_time)
  ON public.auto_apply_applications TO authenticated;

CREATE OR REPLACE FUNCTION public.guard_auto_apply_status()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_user = 'authenticated' AND NEW.status IS DISTINCT FROM OLD.status AND NOT (
    (NEW.status = 'queued' AND OLD.status IN ('needs_input', 'needs_login'))
    OR (NEW.status = 'submitted' AND OLD.status IN ('needs_login', 'needs_manual_action'))
  ) THEN
    RAISE EXCEPTION 'This application cannot be changed that way.';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS guard_auto_apply_status ON public.auto_apply_applications;
CREATE TRIGGER guard_auto_apply_status BEFORE UPDATE ON public.auto_apply_applications
  FOR EACH ROW EXECUTE FUNCTION public.guard_auto_apply_status();
