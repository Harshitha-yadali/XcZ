-- One free resume score check per user, granted on the server.
-- The old free trial created its 'lite_check' subscription row from the
-- browser, which RLS no longer allows (and the plan was dropped from the
-- client), so no one has had a free check since Sep 2025. Anyone who ever had
-- a 'lite_check' row already used their free check and gets nothing more.
-- reserve_user_credit already spends score checks across all active
-- subscriptions, so this row works next to paid plans.
CREATE OR REPLACE FUNCTION public.claim_free_score_check()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user uuid := auth.uid();
BEGIN
  IF v_user IS NULL THEN
    RETURN false;
  END IF;
  -- Serialize per user so two tabs can't both claim it.
  PERFORM pg_advisory_xact_lock(hashtext('free_score_check:' || v_user::text));
  IF EXISTS (SELECT 1 FROM subscriptions WHERE user_id = v_user AND plan_id = 'lite_check') THEN
    RETURN false;
  END IF;
  INSERT INTO subscriptions (user_id, plan_id, status, start_date, end_date,
                             optimizations_total, score_checks_total, coupon_used)
  VALUES (v_user, 'lite_check', 'active', now(), now() + interval '365 days',
          0, 1, 'free_first_check');
  RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION public.claim_free_score_check() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.claim_free_score_check() TO authenticated;
