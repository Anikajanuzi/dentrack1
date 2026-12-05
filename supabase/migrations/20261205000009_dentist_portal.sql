-- ─────────────────────────────────────────────────────────────
-- 0009 · Optional dentist portal, lab requests and case messages
--
-- ADDITIVE ONLY. Creates new tables, functions and one extra trigger on auth.users.
-- No existing table, column, row, policy or function is changed or dropped, so it is safe to
-- run on a database that already holds data. Every statement is idempotent.
--
-- Security model
-- • Dentists are NOT laboratory members. They never get a laboratory_memberships row, so every
--   existing policy (is_lab_member / is_lab_admin) keeps denying them all laboratory tables.
-- • A dentist account links a login to one `dentists` row of one laboratory.
-- • Dentists reach data ONLY through the SECURITY DEFINER functions below, each of which checks
--   that the case belongs to one of the caller's own dentist records. They see their own cases'
--   reference, patient reference, type of work, dates and a simplified status: never prices,
--   technicians, trays, internal notes, costs, other dentists' cases or laboratory figures.
-- • Messages have a visibility: 'shared' (laboratory ↔ dentist) or 'internal' (laboratory only).
--   Dentist-facing functions return shared messages only.
-- ─────────────────────────────────────────────────────────────

create table if not exists public.dentist_accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  laboratory_id uuid not null references public.laboratories(id) on delete cascade,
  dentist_id uuid not null references public.dentists(id) on delete cascade,
  is_active boolean not null default true,
  last_seen_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, dentist_id)
);
create index if not exists dentist_accounts_dentist_idx on public.dentist_accounts (dentist_id);

create table if not exists public.dentist_invitations (
  id uuid primary key default gen_random_uuid(),
  laboratory_id uuid not null references public.laboratories(id) on delete cascade,
  dentist_id uuid not null references public.dentists(id) on delete cascade,
  email text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  invited_by uuid references auth.users(id),
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists dentist_invitations_pending_uq
  on public.dentist_invitations (dentist_id, lower(email)) where accepted_at is null;

create table if not exists public.case_requests (
  id uuid primary key default gen_random_uuid(),
  laboratory_id uuid not null references public.laboratories(id) on delete cascade,
  dentist_id uuid not null references public.dentists(id) on delete cascade,
  clinic_id uuid not null references public.clinics(id) on delete cascade,
  submitted_by uuid references auth.users(id),
  patient_reference text not null check (length(trim(patient_reference)) between 1 and 60),
  category_id uuid references public.prosthetic_categories(id) on delete set null,
  work_description text check (work_description is null or length(work_description) <= 200),
  units int not null default 1 check (units between 1 and 64),
  tooth_numbers text check (tooth_numbers is null or length(tooth_numbers) <= 120),
  shade text check (shade is null or length(shade) <= 40),
  requested_due_date date,
  instructions text check (instructions is null or length(instructions) <= 4000),
  status text not null default 'submitted' check (status in ('submitted', 'accepted', 'declined', 'withdrawn')),
  case_id uuid references public.cases(id) on delete set null,
  decision_note text check (decision_note is null or length(decision_note) <= 1000),
  decided_by uuid references auth.users(id),
  decided_at timestamptz,
  submission_key uuid unique, -- idempotency: the same form submission cannot create two requests
  created_at timestamptz not null default now()
);
create index if not exists case_requests_lab_idx on public.case_requests (laboratory_id, status, created_at desc);
create index if not exists case_requests_dentist_idx on public.case_requests (dentist_id, created_at desc);

create table if not exists public.case_messages (
  id uuid primary key default gen_random_uuid(),
  laboratory_id uuid not null references public.laboratories(id) on delete cascade,
  case_id uuid not null references public.cases(id) on delete cascade,
  author_id uuid references auth.users(id) on delete set null,
  author_side text not null check (author_side in ('lab', 'dentist')),
  visibility text not null default 'shared' check (visibility in ('shared', 'internal')),
  kind text not null default 'message' check (kind in ('message', 'question', 'due_date_change')),
  body text not null check (length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now(),
  check (author_side = 'lab' or visibility = 'shared')
);
create index if not exists case_messages_case_idx on public.case_messages (case_id, created_at);

-- Per-person read marker, for unread indicators on both sides.
create table if not exists public.case_message_reads (
  user_id uuid not null references auth.users(id) on delete cascade,
  case_id uuid not null references public.cases(id) on delete cascade,
  last_read_at timestamptz not null default now(),
  primary key (user_id, case_id)
);

-- ── Row Level Security ───────────────────────────────────────
alter table public.dentist_accounts enable row level security;
alter table public.dentist_invitations enable row level security;
alter table public.case_requests enable row level security;
alter table public.case_messages enable row level security;
alter table public.case_message_reads enable row level security;
revoke all on public.dentist_accounts, public.dentist_invitations, public.case_requests,
  public.case_messages, public.case_message_reads from anon;
-- Writes go through the functions below; direct table access is read-only for laboratory members.
revoke insert, update, delete on public.dentist_accounts, public.dentist_invitations, public.case_requests,
  public.case_messages, public.case_message_reads from authenticated;
grant select on public.dentist_accounts, public.dentist_invitations, public.case_requests,
  public.case_messages, public.case_message_reads to authenticated;

drop policy if exists dentist_accounts_select on public.dentist_accounts;
create policy dentist_accounts_select on public.dentist_accounts for select to authenticated
  using (is_lab_admin(laboratory_id) or user_id = auth.uid());
drop policy if exists dentist_invitations_select on public.dentist_invitations;
create policy dentist_invitations_select on public.dentist_invitations for select to authenticated
  using (is_lab_admin(laboratory_id));
drop policy if exists case_requests_select on public.case_requests;
create policy case_requests_select on public.case_requests for select to authenticated
  using (is_lab_member(laboratory_id));
drop policy if exists case_messages_select on public.case_messages;
create policy case_messages_select on public.case_messages for select to authenticated
  using (is_lab_member(laboratory_id));
drop policy if exists case_message_reads_select on public.case_message_reads;
create policy case_message_reads_select on public.case_message_reads for select to authenticated
  using (user_id = auth.uid());

-- ── Helpers ──────────────────────────────────────────────────
-- Dentist records (in any laboratory) that the signed-in user may act for.
create or replace function public.my_dentist_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select a.dentist_id from dentist_accounts a where a.user_id = auth.uid() and a.is_active
$$;

create or replace function public.is_case_dentist(p_case uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from cases c where c.id = p_case and c.dentist_id in (select my_dentist_ids())
  )
$$;

-- What a dentist is told about progress: never internal stage names.
create or replace function public.dentist_status(c public.cases) returns text
language sql stable security definer set search_path = public as $$
  select case
    when c.lifecycle = 'cancelled' then 'cancelled'
    when c.lifecycle = 'delivered' then 'delivered'
    when c.lifecycle = 'completed' then 'ready'
    when (select system_key from production_stages s where s.id = c.stage_id) = 'received' then 'received'
    else 'in_production'
  end
$$;

-- Link pending dentist invitations to a login (by the login's own, server-side email).
create or replace function public._link_dentist_invitations(p_user uuid, p_email text) returns int
language plpgsql security definer set search_path = public as $$
declare inv record; n int := 0;
begin
  if p_user is null or p_email is null then return 0; end if;
  for inv in select * from dentist_invitations i where lower(i.email) = lower(p_email) and i.accepted_at is null loop
    insert into dentist_accounts (user_id, laboratory_id, dentist_id) values (p_user, inv.laboratory_id, inv.dentist_id)
    on conflict (user_id, dentist_id) do update set is_active = true;
    update dentist_invitations set accepted_at = now() where id = inv.id;
    n := n + 1;
  end loop;
  return n;
end $$;

create or replace function public.handle_new_user_dentist() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  perform _link_dentist_invitations(new.id, new.email);
  return new;
end $$;
drop trigger if exists on_auth_user_created_dentist on auth.users;
create trigger on_auth_user_created_dentist after insert on auth.users
  for each row execute function public.handle_new_user_dentist();

-- Existing accounts: claim invitations sent to the address this login is registered with.
create or replace function public.claim_dentist_invitations() returns int
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not authenticated' using errcode = '28000'; end if;
  return _link_dentist_invitations(auth.uid(), (select email from auth.users where id = auth.uid()));
end $$;

-- ── Laboratory side ──────────────────────────────────────────
create or replace function public.invite_dentist(p_dentist uuid, p_email text) returns uuid
language plpgsql security definer set search_path = public as $$
declare d dentists; v uuid; v_user uuid;
begin
  select * into d from dentists where id = p_dentist;
  if not found then raise exception 'Dentist not found' using errcode = 'P0002'; end if;
  perform assert_admin(d.laboratory_id);
  if p_email is null or p_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email address'; end if;
  insert into dentist_invitations (laboratory_id, dentist_id, email, invited_by)
  values (d.laboratory_id, p_dentist, lower(trim(p_email)), auth.uid())
  on conflict (dentist_id, lower(email)) where accepted_at is null do update set created_at = now()
  returning id into v;
  -- Someone already registered with that address is linked straight away.
  select id into v_user from auth.users where lower(email) = lower(trim(p_email));
  if v_user is not null then perform _link_dentist_invitations(v_user, lower(trim(p_email))); end if;
  perform _log(d.laboratory_id, 'dentist.invited', format('%s invited to the dentist portal', d.full_name));
  return v;
end $$;

create or replace function public.set_dentist_access(p_dentist uuid, p_active boolean) returns void
language plpgsql security definer set search_path = public as $$
declare d dentists;
begin
  select * into d from dentists where id = p_dentist;
  if not found then raise exception 'Dentist not found' using errcode = 'P0002'; end if;
  perform assert_admin(d.laboratory_id);
  update dentist_accounts set is_active = p_active where dentist_id = p_dentist;
  if not p_active then
    delete from dentist_invitations where dentist_id = p_dentist and accepted_at is null;
  end if;
  perform _log(d.laboratory_id, 'dentist.access', format('Portal access for %s %s', d.full_name, case when p_active then 'enabled' else 'removed' end));
end $$;

-- Accept a request: creates the case with create_case() (same validation and permissions as any
-- new case) and links it. The laboratory decides tray, technician, stage and price.
create or replace function public.accept_case_request(p_request uuid, p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare r case_requests; v_case uuid;
begin
  select * into r from case_requests where id = p_request for update;
  if not found then raise exception 'Request not found' using errcode = 'P0002'; end if;
  perform assert_member(r.laboratory_id);
  if r.status <> 'submitted' then raise exception 'This request has already been handled'; end if;
  v_case := create_case(r.laboratory_id, p || jsonb_build_object('clinic_id', r.clinic_id, 'dentist_id', r.dentist_id));
  update case_requests set status = 'accepted', case_id = v_case, decided_by = auth.uid(), decided_at = now() where id = p_request;
  -- The dentist's instructions travel with the case as its first shared message.
  if nullif(trim(coalesce(r.instructions, '')), '') is not null then
    insert into case_messages (laboratory_id, case_id, author_id, author_side, visibility, kind, body, created_at)
    values (r.laboratory_id, v_case, r.submitted_by, 'dentist', 'shared', 'message', trim(r.instructions), r.created_at);
  end if;
  perform _log(r.laboratory_id, 'request.accepted', format('Request from the dentist portal accepted as %s', (select reference from cases where id = v_case)), v_case);
  return v_case;
end $$;

create or replace function public.decline_case_request(p_request uuid, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare r case_requests;
begin
  select * into r from case_requests where id = p_request for update;
  if not found then raise exception 'Request not found' using errcode = 'P0002'; end if;
  perform assert_admin(r.laboratory_id);
  if r.status <> 'submitted' then raise exception 'This request has already been handled'; end if;
  if length(trim(coalesce(p_reason, ''))) < 3 then raise exception 'Tell the dentist why the request was declined'; end if;
  update case_requests set status = 'declined', decision_note = trim(p_reason), decided_by = auth.uid(), decided_at = now() where id = p_request;
  perform _log(r.laboratory_id, 'request.declined', format('Request for patient %s declined', r.patient_reference));
end $$;

-- ── Messages (both sides) ────────────────────────────────────
-- Laboratory members may post shared or internal messages; the case's dentist may post shared ones.
create or replace function public.post_case_message(p_case uuid, p_body text, p_visibility text default 'shared', p_kind text default 'message') returns uuid
language plpgsql security definer set search_path = public as $$
declare c cases; v uuid; v_side text;
begin
  if auth.uid() is null then raise exception 'Not authenticated' using errcode = '28000'; end if;
  select * into c from cases where id = p_case;
  if not found then raise exception 'Case not found' using errcode = 'P0002'; end if;
  if is_lab_member(c.laboratory_id) then
    v_side := 'lab';
    if p_visibility not in ('shared', 'internal') then raise exception 'Choose who can see this message'; end if;
    if p_visibility = 'shared' and c.dentist_id is null then raise exception 'This case has no dentist to message'; end if;
  elsif is_case_dentist(p_case) then
    v_side := 'dentist';
    p_visibility := 'shared';
    if p_kind = 'due_date_change' then p_kind := 'message'; end if;
  else
    raise exception 'Case not found' using errcode = 'P0002'; -- never reveal that the case exists
  end if;
  if p_kind not in ('message', 'question', 'due_date_change') then p_kind := 'message'; end if;
  if c.archived_at is not null then raise exception 'Archived cases cannot receive messages'; end if;
  insert into case_messages (laboratory_id, case_id, author_id, author_side, visibility, kind, body)
  values (c.laboratory_id, p_case, auth.uid(), v_side, p_visibility, p_kind, trim(p_body))
  returning id into v;
  insert into case_message_reads (user_id, case_id, last_read_at) values (auth.uid(), p_case, now())
  on conflict (user_id, case_id) do update set last_read_at = now();
  if v_side = 'dentist' then
    perform _notify(c.laboratory_id, (select user_id from technicians where id = c.technician_id), 'system',
      format('Dentist replied on %s', c.reference), left(trim(p_body), 140), format('/cases/%s?tab=messages', p_case), p_case);
    perform _notify_admins(c.laboratory_id, 'system', format('Dentist replied on %s', c.reference),
      left(trim(p_body), 140), format('/cases/%s?tab=messages', p_case), p_case);
  end if;
  return v;
end $$;

create or replace function public.mark_case_messages_read(p_case uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_lab uuid;
begin
  if auth.uid() is null then raise exception 'Not authenticated' using errcode = '28000'; end if;
  select laboratory_id into v_lab from cases where id = p_case;
  if v_lab is null or not (is_lab_member(v_lab) or is_case_dentist(p_case)) then return; end if;
  insert into case_message_reads (user_id, case_id, last_read_at) values (auth.uid(), p_case, now())
  on conflict (user_id, case_id) do update set last_read_at = now();
end $$;

-- ── Dentist side ─────────────────────────────────────────────
-- Everything the portal home needs, scoped to the caller's own dentist records.
create or replace function public.dentist_portal() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Not authenticated' using errcode = '28000'; end if;
  return jsonb_build_object(
    'accounts', coalesce((
      select jsonb_agg(jsonb_build_object('dentist_id', d.id, 'dentist', d.full_name, 'clinic_id', cl.id, 'clinic', cl.name,
        'laboratory_id', l.id, 'laboratory', l.name, 'currency', l.currency, 'timezone', l.timezone) order by l.name, d.full_name)
      from dentist_accounts a join dentists d on d.id = a.dentist_id join clinics cl on cl.id = d.clinic_id
      join laboratories l on l.id = a.laboratory_id
      where a.user_id = auth.uid() and a.is_active), '[]'::jsonb),
    'categories', coalesce((
      select jsonb_agg(jsonb_build_object('id', pc.id, 'laboratory_id', pc.laboratory_id, 'name', pc.name) order by pc.position, pc.name)
      from prosthetic_categories pc
      where pc.is_active and pc.laboratory_id in (select laboratory_id from dentist_accounts where user_id = auth.uid() and is_active)), '[]'::jsonb),
    'cases', coalesce((
      select jsonb_agg(x order by (x->>'sort')::int, x->>'due_date') from (
        select jsonb_build_object(
          'id', c.id, 'reference', c.reference, 'patient_reference', p.reference,
          'category', pc.name, 'service', sv.name, 'units', c.units, 'tooth_numbers', c.tooth_numbers, 'shade', c.shade,
          'received_date', c.received_date, 'due_date', c.due_date, 'status', dentist_status(c),
          'completed_at', c.completed_at, 'delivered_at', c.delivered_at, 'laboratory', l.name,
          'sort', case when c.lifecycle in ('active', 'completed') then 0 else 1 end,
          'unread', (select count(*) from case_messages m where m.case_id = c.id and m.visibility = 'shared' and m.author_side = 'lab'
                       and m.created_at > coalesce((select last_read_at from case_message_reads r where r.case_id = c.id and r.user_id = auth.uid()), '-infinity')),
          'question_open', exists (select 1 from case_messages q where q.case_id = c.id and q.visibility = 'shared' and q.kind = 'question'
                       and not exists (select 1 from case_messages a2 where a2.case_id = c.id and a2.author_side = 'dentist' and a2.created_at > q.created_at))
        ) x
        from cases c
        join prosthetic_categories pc on pc.id = c.category_id
        left join services sv on sv.id = c.service_id
        left join patients p on p.id = c.patient_id
        join laboratories l on l.id = c.laboratory_id
        where c.dentist_id in (select my_dentist_ids()) and c.archived_at is null
          and (c.lifecycle in ('active', 'completed') or coalesce(c.delivered_at, c.cancelled_at, c.created_at) > now() - interval '120 days')
      ) s), '[]'::jsonb),
    'requests', coalesce((
      select jsonb_agg(jsonb_build_object('id', r.id, 'patient_reference', r.patient_reference, 'category', pc.name,
        'work_description', r.work_description, 'requested_due_date', r.requested_due_date, 'status', r.status,
        'decision_note', r.decision_note, 'created_at', r.created_at, 'laboratory', l.name) order by r.created_at desc)
      from case_requests r left join prosthetic_categories pc on pc.id = r.category_id join laboratories l on l.id = r.laboratory_id
      where r.dentist_id in (select my_dentist_ids()) and r.status in ('submitted', 'declined')
        and r.created_at > now() - interval '120 days'), '[]'::jsonb)
  );
end $$;

create or replace function public.dentist_case(p_case uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c cases;
begin
  if auth.uid() is null then raise exception 'Not authenticated' using errcode = '28000'; end if;
  select * into c from cases where id = p_case;
  if not found or not is_case_dentist(p_case) then raise exception 'Case not found' using errcode = 'P0002'; end if;
  return jsonb_build_object(
    'id', c.id, 'reference', c.reference, 'status', dentist_status(c),
    'patient_reference', (select reference from patients where id = c.patient_id),
    'category', (select name from prosthetic_categories where id = c.category_id),
    'service', (select name from services where id = c.service_id),
    'units', c.units, 'tooth_numbers', c.tooth_numbers, 'shade', c.shade,
    'received_date', c.received_date, 'due_date', c.due_date, 'completed_at', c.completed_at, 'delivered_at', c.delivered_at,
    'laboratory', (select name from laboratories where id = c.laboratory_id),
    'timezone', (select timezone from laboratories where id = c.laboratory_id),
    'archived', c.archived_at is not null,
    -- Public milestones only: when each simplified status was reached.
    'timeline', coalesce((
      select jsonb_agg(jsonb_build_object('status', st, 'at', at) order by at) from (
        select 'received' as st, c.created_at as at
        union all
        select 'in_production', min(h.changed_at) from case_status_history h join production_stages s on s.id = h.to_stage_id
          where h.case_id = c.id and s.system_key is null having min(h.changed_at) is not null
        union all select 'ready', c.completed_at where c.completed_at is not null
        union all select 'delivered', c.delivered_at where c.delivered_at is not null
        union all select 'cancelled', c.cancelled_at where c.cancelled_at is not null
      ) t), '[]'::jsonb),
    'messages', coalesce((
      select jsonb_agg(jsonb_build_object('id', m.id, 'side', m.author_side, 'kind', m.kind, 'body', m.body, 'created_at', m.created_at,
        'author', case when m.author_side = 'dentist' then coalesce(pr.full_name, 'Dentist') else (select name from laboratories where id = c.laboratory_id) end,
        'mine', m.author_id = auth.uid()) order by m.created_at)
      from case_messages m left join profiles pr on pr.id = m.author_id
      where m.case_id = c.id and m.visibility = 'shared'), '[]'::jsonb)
  );
end $$;

create or replace function public.submit_case_request(p_dentist uuid, p jsonb, p_submission_key uuid default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare d dentists; v uuid; v_cat uuid := nullif(p ->> 'category_id', '')::uuid; v_due date := nullif(p ->> 'requested_due_date', '')::date;
begin
  if auth.uid() is null then raise exception 'Not authenticated' using errcode = '28000'; end if;
  if p_dentist not in (select my_dentist_ids()) then raise exception 'Not allowed' using errcode = '42501'; end if;
  if p_submission_key is not null then
    select id into v from case_requests where submission_key = p_submission_key and submitted_by = auth.uid();
    if found then return v; end if; -- the same submission sent twice
  end if;
  select * into d from dentists where id = p_dentist;
  if nullif(trim(coalesce(p ->> 'patient_reference', '')), '') is null then raise exception 'Patient reference is required'; end if;
  if v_cat is null and nullif(trim(coalesce(p ->> 'work_description', '')), '') is null then raise exception 'Choose the type of work'; end if;
  if v_cat is not null and not exists (select 1 from prosthetic_categories where id = v_cat and laboratory_id = d.laboratory_id) then
    raise exception 'Category not found';
  end if;
  if v_due is not null and v_due < lab_today(d.laboratory_id) then raise exception 'The requested date is in the past'; end if;
  insert into case_requests (laboratory_id, dentist_id, clinic_id, submitted_by, patient_reference, category_id, work_description,
    units, tooth_numbers, shade, requested_due_date, instructions, submission_key)
  values (d.laboratory_id, d.id, d.clinic_id, auth.uid(), trim(p ->> 'patient_reference'), v_cat, nullif(trim(coalesce(p ->> 'work_description', '')), ''),
    coalesce(nullif(p ->> 'units', '')::int, 1), nullif(trim(coalesce(p ->> 'tooth_numbers', '')), ''), nullif(trim(coalesce(p ->> 'shade', '')), ''),
    v_due, nullif(trim(coalesce(p ->> 'instructions', '')), ''), p_submission_key)
  returning id into v;
  perform _notify_admins(d.laboratory_id, 'system', format('New request from %s', d.full_name),
    format('Patient %s', trim(p ->> 'patient_reference')), '/cases/requests', null, null, false);
  return v;
end $$;

create or replace function public.withdraw_case_request(p_request uuid) returns void
language plpgsql security definer set search_path = public as $$
declare r case_requests;
begin
  select * into r from case_requests where id = p_request for update;
  if not found or r.dentist_id not in (select my_dentist_ids()) then raise exception 'Request not found' using errcode = 'P0002'; end if;
  if r.status <> 'submitted' then raise exception 'The laboratory has already handled this request'; end if;
  update case_requests set status = 'withdrawn', decided_at = now() where id = p_request;
end $$;

-- Internal helpers are not callable from the API; public functions are not callable signed-out.
revoke execute on function public._link_dentist_invitations(uuid, text) from public, anon, authenticated;
revoke execute on function public.handle_new_user_dentist() from public, anon, authenticated;
revoke execute on function public.dentist_status(public.cases) from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array[
    'my_dentist_ids()', 'is_case_dentist(uuid)', 'claim_dentist_invitations()', 'invite_dentist(uuid, text)',
    'set_dentist_access(uuid, boolean)', 'accept_case_request(uuid, jsonb)', 'decline_case_request(uuid, text)',
    'post_case_message(uuid, text, text, text)', 'mark_case_messages_read(uuid)', 'dentist_portal()', 'dentist_case(uuid)',
    'submit_case_request(uuid, jsonb, uuid)', 'withdraw_case_request(uuid)'
  ] loop
    execute format('revoke execute on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;
