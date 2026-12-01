/*
  # Auto Apply gets its own credit

  Auto Apply (the runner fills and sends the form) is priced on its own,
  bought in Auto Apply packs. Smart Apply (tailored resume, the user submits)
  keeps using one Quick credit.

  Auto Apply credits only come as add-ons (user_addon_credits); no plan
  includes them, so the subscription side always counts 0 for them.

  1. An `auto_apply` addon type.
  2. Reservations may hold an `auto_apply` credit.
  3. reserve_user_credit and consume_user_credits accept `auto_apply`.
     Refunds (refund_user_credit_reservation, refund_auto_apply_credit) already
     give add-on allocations back generically, so they need no change.
*/

INSERT INTO public.addon_types (name, type_key, unit_price, description)
SELECT 'Auto Apply', 'auto_apply', 2900, 'Auto Apply credit: we fill and send one job application for you'
WHERE NOT EXISTS (SELECT 1 FROM public.addon_types WHERE type_key = 'auto_apply');

ALTER TABLE public.credit_usage_reservations
  DROP CONSTRAINT IF EXISTS credit_usage_reservations_credit_type_check;
ALTER TABLE public.credit_usage_reservations
  ADD CONSTRAINT credit_usage_reservations_credit_type_check
  CHECK (credit_type IN ('optimization', 'score_check', 'auto_apply'));

-- Same as 20260718160000, plus 'auto_apply' (add-on only).
CREATE OR REPLACE FUNCTION public.reserve_user_credit(
  p_request_key text,
  p_credit_type text,
  p_quantity integer DEFAULT 1,
  p_optimization_tier text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_tier text := CASE WHEN p_credit_type = 'optimization' THEN COALESCE(p_optimization_tier, 'quick') ELSE NULL END;
  v_existing public.credit_usage_reservations%ROWTYPE;
  v_remaining_to_allocate integer := p_quantity;
  v_take integer;
  v_allocations jsonb := '[]'::jsonb;
  v_addon record;
  v_subscription record;
  v_consume jsonb;
  v_reservation_id uuid;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
  IF p_request_key IS NULL OR length(trim(p_request_key)) < 8 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid request key.');
  END IF;
  IF p_credit_type NOT IN ('optimization', 'score_check', 'auto_apply') OR p_quantity < 1 OR p_quantity > 10 THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid reservation request.');
  END IF;
  IF p_credit_type = 'optimization' AND v_tier NOT IN ('quick', 'smart', 'deep') THEN
    RETURN jsonb_build_object('success', false, 'error', 'Invalid optimization tier.');
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended(v_user_id::text || ':' || p_request_key, 0));

  SELECT * INTO v_existing
  FROM public.credit_usage_reservations
  WHERE user_id = v_user_id AND request_key = p_request_key
  FOR UPDATE;
  IF FOUND THEN
    RETURN jsonb_build_object(
      'success', v_existing.status IN ('reserved', 'finalized'),
      'reservation_id', v_existing.id,
      'status', v_existing.status,
      'error', CASE WHEN v_existing.status = 'refunded' THEN 'This request was already refunded.' ELSE NULL END
    );
  END IF;

  FOR v_addon IN
    SELECT credits.id, COALESCE(credits.quantity_remaining, 0)::integer AS available
    FROM public.user_addon_credits credits
    JOIN public.addon_types types ON types.id = credits.addon_type_id
    WHERE credits.user_id = v_user_id
      AND types.type_key = p_credit_type
      AND (p_credit_type <> 'optimization' OR COALESCE(credits.optimization_tier, 'quick') = v_tier)
      AND COALESCE(credits.quantity_remaining, 0) > 0
    ORDER BY credits.purchased_at, credits.id
    FOR UPDATE OF credits
  LOOP
    EXIT WHEN v_remaining_to_allocate = 0;
    v_take := LEAST(v_remaining_to_allocate, v_addon.available);
    v_allocations := v_allocations || jsonb_build_array(jsonb_build_object('source', 'addon', 'id', v_addon.id, 'quantity', v_take));
    v_remaining_to_allocate := v_remaining_to_allocate - v_take;
  END LOOP;

  FOR v_subscription IN
    SELECT subscriptions.id,
      CASE
        WHEN p_credit_type = 'optimization' AND v_tier = 'quick' THEN COALESCE(quick_optimizations_total, 0) - COALESCE(quick_optimizations_used, 0)
        WHEN p_credit_type = 'optimization' AND v_tier = 'smart' THEN COALESCE(smart_optimizations_total, 0) - COALESCE(smart_optimizations_used, 0)
        WHEN p_credit_type = 'optimization' AND v_tier = 'deep' THEN COALESCE(deep_optimizations_total, 0) - COALESCE(deep_optimizations_used, 0)
        WHEN p_credit_type = 'score_check' THEN COALESCE(score_checks_total, 0) - COALESCE(score_checks_used, 0)
        ELSE 0 -- auto_apply: no plan includes it
      END::integer AS available
    FROM public.subscriptions subscriptions
    WHERE subscriptions.user_id = v_user_id AND subscriptions.status = 'active'
    ORDER BY subscriptions.created_at, subscriptions.id
    FOR UPDATE OF subscriptions
  LOOP
    EXIT WHEN v_remaining_to_allocate = 0;
    v_take := LEAST(v_remaining_to_allocate, GREATEST(0, v_subscription.available));
    CONTINUE WHEN v_take = 0;
    v_allocations := v_allocations || jsonb_build_array(jsonb_build_object('source', 'subscription', 'id', v_subscription.id, 'quantity', v_take));
    v_remaining_to_allocate := v_remaining_to_allocate - v_take;
  END LOOP;

  IF v_remaining_to_allocate <> 0 THEN
    RETURN jsonb_build_object('success', false, 'remaining', p_quantity - v_remaining_to_allocate, 'error', 'Insufficient credits.');
  END IF;

  v_consume := public.consume_user_credits(p_credit_type, p_quantity, v_tier);
  IF NOT COALESCE((v_consume->>'success')::boolean, false) THEN RETURN v_consume; END IF;

  INSERT INTO public.credit_usage_reservations(user_id, request_key, credit_type, optimization_tier, quantity, allocations)
  VALUES (v_user_id, p_request_key, p_credit_type, v_tier, p_quantity, v_allocations)
  RETURNING id INTO v_reservation_id;

  RETURN v_consume || jsonb_build_object('reservation_id', v_reservation_id, 'status', 'reserved');
END;
$$;

-- Same as 20260718120000, plus 'auto_apply' (add-on only: every subscription
-- CASE falls through to 0 for it).
CREATE OR REPLACE FUNCTION public.consume_user_credits(
  p_credit_type text,
  p_quantity integer DEFAULT 1,
  p_optimization_tier text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_tier text := CASE
    WHEN p_credit_type = 'optimization' THEN COALESCE(p_optimization_tier, 'quick')
    ELSE NULL
  END;
  v_available integer := 0;
  v_to_consume integer := p_quantity;
  v_take integer := 0;
  v_addon record;
  v_subscription record;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 100 THEN
    RETURN jsonb_build_object('success', false, 'remaining', 0, 'error', 'Invalid credit quantity.');
  END IF;

  IF p_credit_type NOT IN ('optimization', 'score_check', 'linkedin_messages', 'guided_build', 'auto_apply') THEN
    RETURN jsonb_build_object('success', false, 'remaining', 0, 'error', 'Invalid credit type.');
  END IF;

  IF p_credit_type = 'optimization' AND v_tier NOT IN ('quick', 'smart', 'deep') THEN
    RETURN jsonb_build_object('success', false, 'remaining', 0, 'error', 'Invalid optimization tier.');
  END IF;

  FOR v_addon IN
    SELECT credits.id, GREATEST(0, COALESCE(credits.quantity_remaining, 0))::integer AS remaining
    FROM public.user_addon_credits AS credits
    JOIN public.addon_types AS types ON types.id = credits.addon_type_id
    WHERE credits.user_id = v_user_id
      AND types.type_key = p_credit_type
      AND (p_credit_type <> 'optimization' OR COALESCE(credits.optimization_tier, 'quick') = v_tier)
      AND COALESCE(credits.quantity_remaining, 0) > 0
    ORDER BY credits.purchased_at ASC, credits.id ASC
    FOR UPDATE OF credits
  LOOP
    v_available := v_available + v_addon.remaining;
  END LOOP;

  FOR v_subscription IN
    SELECT
      subscriptions.id,
      CASE
        WHEN p_credit_type = 'optimization' AND v_tier = 'quick' THEN COALESCE(subscriptions.quick_optimizations_total, 0)
        WHEN p_credit_type = 'optimization' AND v_tier = 'smart' THEN COALESCE(subscriptions.smart_optimizations_total, 0)
        WHEN p_credit_type = 'optimization' AND v_tier = 'deep' THEN COALESCE(subscriptions.deep_optimizations_total, 0)
        WHEN p_credit_type = 'score_check' THEN COALESCE(subscriptions.score_checks_total, 0)
        WHEN p_credit_type = 'linkedin_messages' THEN COALESCE(subscriptions.linkedin_messages_total, 0)
        WHEN p_credit_type = 'guided_build' THEN COALESCE(subscriptions.guided_builds_total, 0)
        ELSE 0
      END::integer AS total,
      CASE
        WHEN p_credit_type = 'optimization' AND v_tier = 'quick' THEN COALESCE(subscriptions.quick_optimizations_used, 0)
        WHEN p_credit_type = 'optimization' AND v_tier = 'smart' THEN COALESCE(subscriptions.smart_optimizations_used, 0)
        WHEN p_credit_type = 'optimization' AND v_tier = 'deep' THEN COALESCE(subscriptions.deep_optimizations_used, 0)
        WHEN p_credit_type = 'score_check' THEN COALESCE(subscriptions.score_checks_used, 0)
        WHEN p_credit_type = 'linkedin_messages' THEN COALESCE(subscriptions.linkedin_messages_used, 0)
        WHEN p_credit_type = 'guided_build' THEN COALESCE(subscriptions.guided_builds_used, 0)
        ELSE 0
      END::integer AS used
    FROM public.subscriptions AS subscriptions
    WHERE subscriptions.user_id = v_user_id
      AND subscriptions.status = 'active'
    ORDER BY subscriptions.created_at ASC, subscriptions.id ASC
    FOR UPDATE OF subscriptions
  LOOP
    v_available := v_available + GREATEST(0, v_subscription.total - v_subscription.used);
  END LOOP;

  IF v_available < p_quantity THEN
    RETURN jsonb_build_object(
      'success', false,
      'remaining', v_available,
      'error', format(
        'This action requires %s %s credit%s, but only %s are available.',
        p_quantity,
        CASE WHEN p_credit_type = 'optimization' THEN initcap(v_tier) ELSE replace(p_credit_type, '_', ' ') END,
        CASE WHEN p_quantity = 1 THEN '' ELSE 's' END,
        v_available
      )
    );
  END IF;

  FOR v_addon IN
    SELECT credits.id, GREATEST(0, COALESCE(credits.quantity_remaining, 0))::integer AS remaining
    FROM public.user_addon_credits AS credits
    JOIN public.addon_types AS types ON types.id = credits.addon_type_id
    WHERE credits.user_id = v_user_id
      AND types.type_key = p_credit_type
      AND (p_credit_type <> 'optimization' OR COALESCE(credits.optimization_tier, 'quick') = v_tier)
      AND COALESCE(credits.quantity_remaining, 0) > 0
    ORDER BY credits.purchased_at ASC, credits.id ASC
  LOOP
    EXIT WHEN v_to_consume = 0;
    v_take := LEAST(v_to_consume, v_addon.remaining);
    UPDATE public.user_addon_credits
    SET quantity_remaining = quantity_remaining - v_take
    WHERE id = v_addon.id AND user_id = v_user_id;
    v_to_consume := v_to_consume - v_take;
  END LOOP;

  FOR v_subscription IN
    SELECT
      subscriptions.id,
      CASE
        WHEN p_credit_type = 'optimization' AND v_tier = 'quick' THEN COALESCE(subscriptions.quick_optimizations_total, 0)
        WHEN p_credit_type = 'optimization' AND v_tier = 'smart' THEN COALESCE(subscriptions.smart_optimizations_total, 0)
        WHEN p_credit_type = 'optimization' AND v_tier = 'deep' THEN COALESCE(subscriptions.deep_optimizations_total, 0)
        WHEN p_credit_type = 'score_check' THEN COALESCE(subscriptions.score_checks_total, 0)
        WHEN p_credit_type = 'linkedin_messages' THEN COALESCE(subscriptions.linkedin_messages_total, 0)
        WHEN p_credit_type = 'guided_build' THEN COALESCE(subscriptions.guided_builds_total, 0)
        ELSE 0
      END::integer AS total,
      CASE
        WHEN p_credit_type = 'optimization' AND v_tier = 'quick' THEN COALESCE(subscriptions.quick_optimizations_used, 0)
        WHEN p_credit_type = 'optimization' AND v_tier = 'smart' THEN COALESCE(subscriptions.smart_optimizations_used, 0)
        WHEN p_credit_type = 'optimization' AND v_tier = 'deep' THEN COALESCE(subscriptions.deep_optimizations_used, 0)
        WHEN p_credit_type = 'score_check' THEN COALESCE(subscriptions.score_checks_used, 0)
        WHEN p_credit_type = 'linkedin_messages' THEN COALESCE(subscriptions.linkedin_messages_used, 0)
        WHEN p_credit_type = 'guided_build' THEN COALESCE(subscriptions.guided_builds_used, 0)
        ELSE 0
      END::integer AS used
    FROM public.subscriptions AS subscriptions
    WHERE subscriptions.user_id = v_user_id
      AND subscriptions.status = 'active'
    ORDER BY subscriptions.created_at ASC, subscriptions.id ASC
  LOOP
    EXIT WHEN v_to_consume = 0;
    v_take := LEAST(v_to_consume, GREATEST(0, v_subscription.total - v_subscription.used));
    CONTINUE WHEN v_take = 0;

    IF p_credit_type = 'optimization' AND v_tier = 'quick' THEN
      UPDATE public.subscriptions
      SET quick_optimizations_used = quick_optimizations_used + v_take,
          optimizations_used = LEAST(optimizations_total, COALESCE(optimizations_used, 0) + v_take),
          updated_at = now()
      WHERE id = v_subscription.id AND user_id = v_user_id;
    ELSIF p_credit_type = 'optimization' AND v_tier = 'smart' THEN
      UPDATE public.subscriptions
      SET smart_optimizations_used = smart_optimizations_used + v_take,
          optimizations_used = LEAST(optimizations_total, COALESCE(optimizations_used, 0) + v_take),
          updated_at = now()
      WHERE id = v_subscription.id AND user_id = v_user_id;
    ELSIF p_credit_type = 'optimization' AND v_tier = 'deep' THEN
      UPDATE public.subscriptions
      SET deep_optimizations_used = deep_optimizations_used + v_take,
          optimizations_used = LEAST(optimizations_total, COALESCE(optimizations_used, 0) + v_take),
          updated_at = now()
      WHERE id = v_subscription.id AND user_id = v_user_id;
    ELSIF p_credit_type = 'score_check' THEN
      UPDATE public.subscriptions SET score_checks_used = score_checks_used + v_take, updated_at = now()
      WHERE id = v_subscription.id AND user_id = v_user_id;
    ELSIF p_credit_type = 'linkedin_messages' THEN
      UPDATE public.subscriptions SET linkedin_messages_used = linkedin_messages_used + v_take, updated_at = now()
      WHERE id = v_subscription.id AND user_id = v_user_id;
    ELSIF p_credit_type = 'guided_build' THEN
      UPDATE public.subscriptions SET guided_builds_used = guided_builds_used + v_take, updated_at = now()
      WHERE id = v_subscription.id AND user_id = v_user_id;
    END IF;

    v_to_consume := v_to_consume - v_take;
  END LOOP;

  IF v_to_consume <> 0 THEN
    RAISE EXCEPTION 'Credit consumption invariant failed';
  END IF;

  RETURN jsonb_build_object('success', true, 'remaining', v_available - p_quantity);
END;
$$;

REVOKE ALL ON FUNCTION public.reserve_user_credit(text, text, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reserve_user_credit(text, text, integer, text) TO authenticated;
REVOKE ALL ON FUNCTION public.consume_user_credits(text, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.consume_user_credits(text, integer, text) TO authenticated;
