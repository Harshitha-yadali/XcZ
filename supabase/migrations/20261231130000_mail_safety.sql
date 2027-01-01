-- One ledger for every email the edge functions send (EmailService), so that no
-- mail goes twice, nobody gets too many, and sending stops when the provider says no.
-- Login codes are sent by Supabase Auth and never pass through here.

create table if not exists mail_state (
  id boolean primary key default true check (id),
  bulk_paused boolean not null default true,
  bulk_paused_reason text,
  bulk_resumed_at timestamptz,          -- start of the daily ramp in claim_mail_send
  blocked_until timestamptz,            -- the provider refused us: nothing is tried before this
  block_count integer not null default 0,
  updated_at timestamptz not null default now()
);
alter table mail_state enable row level security; -- service role only: no policies
-- Bulk mail starts OFF. To turn it on once the mailbox is healthy:
--   update mail_state set bulk_paused = false, bulk_paused_reason = null, bulk_resumed_at = now(),
--     blocked_until = null, block_count = 0;
insert into mail_state (id, bulk_paused, bulk_paused_reason)
values (true, true, 'Hostinger suspended sending, December 2026') on conflict (id) do nothing;

create table if not exists mail_sends (
  key text primary key,                 -- what this mail is, e.g. purchase:<transaction id>
  recipient text not null,
  kind text not null check (kind in ('transactional', 'internal', 'bulk')),
  list text check (list in ('marketing', 'job_alerts')),
  user_id uuid references auth.users(id) on delete cascade,
  status text not null check (status in ('sending', 'sent', 'retry', 'failed', 'uncertain')),
  bad_address boolean not null default false,
  attempts integer not null default 1,
  next_attempt_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  sent_at timestamptz
);
alter table mail_sends enable row level security; -- service role only: no policies
create index if not exists mail_sends_recipient on mail_sends (recipient, created_at);
create index if not exists mail_sends_bulk on mail_sends (created_at) where kind = 'bulk';
create index if not exists mail_sends_user on mail_sends (user_id, created_at);

-- Bulk mail to one address: at most 2 in 24 hours and 7 in 7 days, never to one that bounced.
create or replace function bulk_address_ok(p_recipient text, p_except text default '')
returns boolean language sql stable security definer set search_path = public as $$
  select count(*) filter (where created_at > now() - interval '24 hours') < 2
     and count(*) < 7
     and not exists (select 1 from mail_sends b where b.recipient = lower(p_recipient) and b.bad_address)
  from mail_sends
  where recipient = lower(p_recipient) and kind = 'bulk' and key <> p_except
    and created_at > now() - interval '7 days';
$$;

-- Asks permission to send one mail. Returns 'send', or the reason not to.
create or replace function claim_mail_send(
  p_key text, p_recipient text, p_kind text, p_list text default null, p_user_id uuid default null
) returns text language plpgsql security definer set search_path = public, auth as $$
declare
  st mail_state;
  m mail_sends;
  addr text := lower(trim(p_recipient));
  hour_n integer; day_n integer; today integer; days numeric;
begin
  -- ponytail: one lock for all mail, held for a few ms; per-recipient locks if volume ever needs it.
  select * into st from mail_state where id for update;
  if not found then return 'ledger_unavailable'; end if;

  select * into m from mail_sends where key = p_key;
  if found then
    if m.status = 'sent' then return 'duplicate'; end if;
    if m.status in ('failed', 'uncertain') then return m.status; end if;
    if m.status = 'sending' then
      if m.updated_at > now() - interval '10 minutes' then return 'in_progress'; end if;
      -- The run died mid-send, so it may have gone out. Bulk is never risked twice.
      if m.kind = 'bulk' then
        update mail_sends set status = 'uncertain', updated_at = now() where key = p_key;
        return 'uncertain';
      end if;
    end if;
    if m.attempts >= 3 then
      update mail_sends set status = 'failed', updated_at = now() where key = p_key;
      return 'failed';
    end if;
    if m.next_attempt_at > now() then return 'backoff'; end if;
  end if;

  if st.blocked_until > now() then return 'blocked'; end if;

  if p_kind = 'bulk' then
    if st.bulk_paused or st.id is null then return 'bulk_paused'; end if;
    -- Only ever to the confirmed address of the account it is about.
    if not exists (select 1 from auth.users u where u.id = p_user_id and lower(u.email) = addr
                   and u.email_confirmed_at is not null and u.deleted_at is null) then
      return 'not_allowed';
    end if;
    if p_list = 'marketing' then
      if exists (select 1 from marketing_emails e where e.user_id = p_user_id and e.unsubscribed_at is not null) then
        return 'unsubscribed';
      end if;
    elsif p_list = 'job_alerts' then
      if not exists (select 1 from job_notification_subscriptions s where s.user_id = p_user_id and s.is_subscribed) then
        return 'unsubscribed';
      end if;
    else
      return 'not_allowed';
    end if;
    if not bulk_address_ok(addr, p_key) then return 'recipient_cap'; end if;
    -- All bulk mail together, per day in India, growing slowly after every resume.
    days := extract(epoch from now() - coalesce(st.bulk_resumed_at, now())) / 86400;
    select coalesce(sum(attempts), 0) into today from mail_sends where kind = 'bulk'
      and created_at >= date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
    if today >= (case when days < 3 then 50 when days < 7 then 100 when days < 14 then 200 else 500 end) then
      return 'daily_cap';
    end if;
  else
    select count(*) filter (where created_at > now() - interval '1 hour'), count(*) into hour_n, day_n
    from mail_sends where recipient = addr and kind <> 'bulk' and key <> p_key and created_at > now() - interval '24 hours';
    if p_kind = 'internal' then
      if day_n >= 200 then return 'recipient_cap'; end if;
    elsif hour_n >= 10 or day_n >= 30 then
      return 'recipient_cap';
    end if;
  end if;

  insert into mail_sends (key, recipient, kind, list, user_id, status)
  values (p_key, addr, p_kind, p_list, p_user_id, 'sending')
  on conflict (key) do update set status = 'sending', attempts = mail_sends.attempts + 1, updated_at = now();
  return 'send';
end;
$$;

-- Records what happened to a claimed mail.
create or replace function finish_mail_send(p_key text, p_outcome text, p_error text default null)
returns void language plpgsql security definer set search_path = public as $$
declare m mail_sends;
begin
  perform 1 from mail_state where id for update;
  update mail_sends set
    status = case
      when p_outcome = 'sent' then 'sent'
      when p_outcome = 'uncertain' then 'uncertain'
      when p_outcome = 'recipient_rejected' then 'failed'
      when p_outcome = 'retry' and attempts >= 3 then 'failed'
      else 'retry' end,
    bad_address = p_outcome = 'recipient_rejected',
    -- A refusal by the provider says nothing about this mail, so it is not counted as a try.
    attempts = case when p_outcome = 'provider_blocked' then greatest(attempts - 1, 0) else attempts end,
    next_attempt_at = case when p_outcome = 'retry'
      then now() + (case when kind = 'bulk' then interval '30 minutes' else interval '1 minute' end) * power(2, attempts - 1) end,
    error = left(p_error, 300),
    sent_at = case when p_outcome = 'sent' then now() end,
    updated_at = now()
  where key = p_key returning * into m;

  if p_outcome = 'sent' then
    update mail_state set blocked_until = null, block_count = 0, updated_at = now() where block_count > 0;
  elsif p_outcome = 'provider_blocked' then
    -- Bulk stays off until a person turns it on. Other mail tries again after 15, 30, then 60 minutes.
    update mail_state set bulk_paused = true, bulk_paused_reason = left(p_error, 300),
      blocked_until = now() + interval '15 minutes' * least(power(2, block_count), 4),
      block_count = block_count + 1, updated_at = now();
  elsif p_outcome = 'recipient_rejected' and m.kind = 'bulk' and
    (select count(*) from mail_sends where kind = 'bulk' and bad_address and updated_at > now() - interval '24 hours') >= 5 then
    update mail_state set bulk_paused = true, bulk_paused_reason = '5 dead addresses in 24 hours', updated_at = now();
  end if;
end;
$$;

-- True only while nothing suggests this order, or another by the same person, was paid.
create or replace function checkout_still_unpaid(p_transaction_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from payment_transactions t
    where t.id = p_transaction_id and t.status = 'pending' and t.subscription_id is null
      and not exists (select 1 from payment_transactions s where s.user_id = t.user_id and s.status = 'success'
                      and s.created_at >= t.created_at - interval '24 hours')
      and not exists (select 1 from user_addon_credits c where c.payment_transaction_id = t.id)
      and not exists (select 1 from session_bookings b where b.payment_transaction_id = t.id)
      and not exists (select 1 from webinar_registrations w where w.payment_transaction_id = t.id and w.payment_status = 'completed'));
$$;

create or replace function due_checkout_reminders(p_limit integer)
returns table (transaction_id uuid, user_id uuid, email text, full_name text, final_amount numeric)
language sql security definer set search_path = public, auth as $$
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
    and u.email_confirmed_at is not null
    and checkout_still_unpaid(t.id)
    and bulk_address_ok(u.email::text)
    and not exists (select 1 from checkout_reminders r
                    where r.user_id = t.user_id and r.sent_at > now() - interval '3 days')
  order by t.created_at
  limit greatest(0, least(p_limit, 50));
$$;

create or replace function next_marketing_recipients(p_limit integer)
returns table (user_id uuid, email text, full_name text)
language sql security definer set search_path = public, auth as $$
  select u.id, u.email::text, coalesce(nullif(p.full_name, ''), u.raw_user_meta_data->>'full_name', '')
  from auth.users u
  left join marketing_emails m on m.user_id = u.id
  left join user_profiles p on p.id = u.id
  where m.unsubscribed_at is null
    and u.email_confirmed_at is not null
    and u.deleted_at is null
    and u.email is not null
    and (m.last_sent_at is null or m.last_sent_at < now() - interval '6 days')
    and bulk_address_ok(u.email::text)
    -- A mail that failed waits its turn here, so it cannot hold up the queue.
    and not exists (select 1 from mail_sends s where s.user_id = u.id and s.key like 'marketing:%'
                    and s.created_at > now() - interval '6 days'
                    and (s.status in ('failed', 'uncertain', 'sending') or s.next_attempt_at > now()))
  order by m.last_sent_at nulls first, u.last_sign_in_at desc nulls last
  limit greatest(0, least(p_limit, 50));
$$;

-- The queue: takes rows so two runs never hold the same one, and drops mail that is a day late.
drop function if exists get_pending_emails(integer);
create function get_pending_emails(p_limit integer default 10)
returns table (id uuid, user_id uuid, email_type text, recipient_email text, email_data jsonb, attempts integer, max_attempts integer)
language plpgsql security definer set search_path = public as $$
begin
  update email_queue q set status = 'failed', error_message = 'Too late to send', processed_at = now(), updated_at = now()
  where q.status in ('pending', 'processing') and q.scheduled_for < now() - interval '24 hours';
  return query
  with due as (
    select q.id from email_queue q
    where q.scheduled_for <= now() and q.attempts < q.max_attempts
      and (q.status = 'pending' or (q.status = 'processing' and q.updated_at < now() - interval '15 minutes'))
    order by q.priority desc, q.scheduled_for
    limit p_limit for update skip locked)
  update email_queue q set status = 'processing', updated_at = now()
  from due where q.id = due.id
  returning q.id, q.user_id, q.email_type, q.recipient_email, q.email_data, q.attempts, q.max_attempts;
end;
$$;

create or replace function update_email_queue_status(p_queue_id uuid, p_status text, p_error_message text default null)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update email_queue set
    status = case when p_status = 'pending' and attempts + 1 >= max_attempts then 'failed' else p_status end,
    error_message = p_error_message,
    attempts = attempts + 1,
    scheduled_for = case when p_status = 'pending' then now() + interval '10 minutes' * power(2, attempts) else scheduled_for end,
    updated_at = now(),
    processed_at = case when p_status in ('sent', 'failed') or attempts + 1 >= max_attempts then now() else processed_at end
  where id = p_queue_id;
  return found;
end;
$$;

-- email_logs refused most rows: failures have no sent_at, only four types were allowed,
-- and the metadata that the win-back limit reads was never added by a migration.
alter table email_logs alter column sent_at drop not null;
alter table email_logs drop constraint if exists email_logs_email_type_check;
alter table email_logs add column if not exists metadata jsonb;

-- These run as the owner, so a signed-in user could read addresses or change the queue.
do $$
declare f text;
begin
  foreach f in array array[
    'bulk_address_ok(text, text)', 'claim_mail_send(text, text, text, text, uuid)', 'finish_mail_send(text, text, text)',
    'checkout_still_unpaid(uuid)', 'due_checkout_reminders(integer)', 'next_marketing_recipients(integer)',
    'get_pending_emails(integer)', 'update_email_queue_status(uuid, text, text)',
    'get_subscribed_users_for_domain(text)', 'log_notification_send(uuid, uuid, text, text)',
    'update_subscription_last_sent(uuid)', 'get_jobs_for_daily_digest(uuid)', 'cleanup_old_notification_logs()'
  ] loop
    if to_regprocedure('public.' || f) is not null then
      execute format('revoke all on function public.%s from public, anon, authenticated', f);
      execute format('grant execute on function public.%s to service_role', f);
    end if;
  end loop;
end $$;
