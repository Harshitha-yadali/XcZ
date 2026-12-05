-- Support crew: chatbot problem reports become tickets; Doctor (support-ticket function)
-- answers them. Approved by Karthik on 2026-12-05.
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id bigserial PRIMARY KEY,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  email text,
  message text NOT NULL,
  chat jsonb NOT NULL DEFAULT '[]'::jsonb,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'answered', 'fixed', 'escalated', 'closed')),
  side text CHECK (side IN ('customer', 'ours', 'unclear')),
  diagnosis text,
  reply text
);
CREATE INDEX IF NOT EXISTS support_tickets_user_idx ON public.support_tickets (user_id, created_at);
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
-- Customers see their own tickets; only the service role writes.
DROP POLICY IF EXISTS "Own tickets" ON public.support_tickets;
CREATE POLICY "Own tickets" ON public.support_tickets FOR SELECT TO authenticated USING (auth.uid() = user_id);
