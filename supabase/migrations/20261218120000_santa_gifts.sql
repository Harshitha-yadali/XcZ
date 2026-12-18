-- Santa lucky gift, Christmas Week 2026 (Karthik, 2026-12-18). Each signed-in user opens the gift box once;
-- the server draws one gift, so reloading cannot re-roll it. create-order sells the gift only to that user, once.
-- Prize keys match SANTA_GIFTS in supabase/functions/_shared/paymentCatalog.ts.

CREATE TABLE IF NOT EXISTS public.santa_gifts (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  prize text NOT NULL CHECK (prize IN ('score_1', 'quick_9', 'deep_39', 'deep_29')),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.santa_gifts ENABLE ROW LEVEL SECURITY;
-- No policies: users reach their row only through open_santa_gift(); create-order uses the service role.

CREATE OR REPLACE FUNCTION public.open_santa_gift()
RETURNS text
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid uuid := auth.uid();
  r double precision := random() * 100;
  drawn text;
BEGIN
  IF uid IS NULL THEN
    RAISE EXCEPTION 'sign in to open your gift';
  END IF;
  IF now() <= timestamptz '2026-12-25 23:59:59+05:30' THEN
    -- Cheap-first mix: Score check Rs 1 30%, Quick Rs 9 30%, Deep Rs 39 25%, Deep Rs 29 15%.
    drawn := CASE WHEN r < 30 THEN 'score_1' WHEN r < 60 THEN 'quick_9' WHEN r < 85 THEN 'deep_39' ELSE 'deep_29' END;
    INSERT INTO public.santa_gifts (user_id, prize) VALUES (uid, drawn) ON CONFLICT (user_id) DO NOTHING;
  END IF;
  RETURN (SELECT prize FROM public.santa_gifts WHERE user_id = uid);
END;
$$;
REVOKE ALL ON FUNCTION public.open_santa_gift() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.open_santa_gift() TO authenticated;
