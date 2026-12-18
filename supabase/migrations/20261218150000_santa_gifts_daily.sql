-- Santa gift, changed the same day (Karthik, 2026-12-18): one new gift a day per user (India date),
-- held for 10 minutes. open_santa_gift() now returns {prize, expires_at}; create-order checks both.

ALTER TABLE public.santa_gifts ADD COLUMN IF NOT EXISTS day date NOT NULL DEFAULT (now() AT TIME ZONE 'Asia/Kolkata')::date;
ALTER TABLE public.santa_gifts DROP CONSTRAINT IF EXISTS santa_gifts_pkey;
ALTER TABLE public.santa_gifts ADD PRIMARY KEY (user_id, day);

DROP FUNCTION IF EXISTS public.open_santa_gift();
CREATE FUNCTION public.open_santa_gift()
RETURNS jsonb
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  today date := (now() AT TIME ZONE 'Asia/Kolkata')::date;
  r double precision := random() * 100;
  g public.santa_gifts;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'sign in to open your gift';
  END IF;
  IF now() <= timestamptz '2026-12-25 23:59:59+05:30' THEN
    -- Cheap-first mix: Score check Rs 1 30%, Quick Rs 9 30%, Deep Rs 39 25%, Deep Rs 29 15%.
    INSERT INTO public.santa_gifts (user_id, day, prize)
    VALUES (uid, today, CASE WHEN r < 30 THEN 'score_1' WHEN r < 60 THEN 'quick_9' WHEN r < 85 THEN 'deep_39' ELSE 'deep_29' END)
    ON CONFLICT (user_id, day) DO NOTHING;
  END IF;
  SELECT * INTO g FROM public.santa_gifts WHERE user_id = uid AND day = today;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object('prize', g.prize, 'expires_at', g.created_at + interval '10 minutes');
END;
$$;
REVOKE ALL ON FUNCTION public.open_santa_gift() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.open_santa_gift() TO authenticated;
