-- Unpaid-checkout reminder email (send-checkout-reminder). One row per reminder.
create table if not exists checkout_reminders (
  transaction_id uuid primary key references payment_transactions(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  sent boolean not null default true,
  sent_at timestamptz not null default now()
);
-- Service role only: no policies.
alter table checkout_reminders enable row level security;
create index if not exists checkout_reminders_user on checkout_reminders (user_id, sent_at);

-- Who is due: the latest unpaid order per person, opened 1–24 h ago, with nothing
-- paid since, not unsubscribed, and no reminder in the last 3 days.
-- Only orders opened after the webhook fix (2026-12-03 08:20 UTC): before it, a paid
-- order could look unpaid here, and such a person must not be told to pay again.
create or replace function due_checkout_reminders(p_limit integer)
returns table (transaction_id uuid, user_id uuid, email text, full_name text, final_amount numeric)
language sql
security definer
set search_path = public, auth
as $$
  select t.id, t.user_id, u.email::text,
         coalesce(nullif(p.full_name, ''), u.raw_user_meta_data->>'full_name', ''), t.final_amount
  from (
    select distinct on (pt.user_id) pt.*
    from payment_transactions pt
    where pt.status = 'pending'
      and pt.final_amount > 0
      and pt.created_at >= '2026-12-03T08:20:00Z'
      and pt.created_at between now() - interval '24 hours' and now() - interval '1 hour'
    order by pt.user_id, pt.created_at desc
  ) t
  join auth.users u on u.id = t.user_id
  left join user_profiles p on p.id = t.user_id
  left join marketing_emails m on m.user_id = t.user_id
  where m.unsubscribed_at is null
    and u.deleted_at is null
    and u.email is not null
    and not exists (select 1 from payment_transactions s
                    where s.user_id = t.user_id and s.status = 'success' and s.created_at >= t.created_at)
    and not exists (select 1 from checkout_reminders r
                    where r.user_id = t.user_id and r.sent_at > now() - interval '3 days')
  order by t.created_at
  limit greatest(0, least(p_limit, 50));
$$;
revoke all on function due_checkout_reminders(integer) from public, anon, authenticated;
grant execute on function due_checkout_reminders(integer) to service_role;

-- The hourly schedule (09:00–21:00 IST) is added separately, only after the email
-- text is approved.
