-- Migration 0009: optional dentist portal. Authorization is checked in the database, not the UI.
\set ON_ERROR_STOP 1
\pset tuples_only on
\pset format unaligned

create table if not exists test.t9 (k text primary key, v uuid);
grant all on test.t9 to authenticated;
create or replace function test.v9(p text) returns uuid language sql stable as $$ select v from test.t9 where k = p $$;
grant execute on function test.v9(text) to authenticated;
create or replace function test.as9(p uuid) returns void language sql as $$
  select set_config('request.jwt.claims', json_build_object('sub', p, 'role', 'authenticated')::text, false)
$$;
grant execute on function test.as9(uuid) to authenticated;
\set as_owner 'reset role; select test.as9(''00000000-0000-0000-0000-0000000009a1''); set role authenticated;'
\set as_tech9 'reset role; select test.as9(''00000000-0000-0000-0000-0000000009a2''); set role authenticated;'
\set as_dent1 'reset role; select test.as9(''00000000-0000-0000-0000-0000000009d1''); set role authenticated;'
\set as_dent2 'reset role; select test.as9(''00000000-0000-0000-0000-0000000009d2''); set role authenticated;'
\set as_other 'reset role; select test.as9(''00000000-0000-0000-0000-0000000009b1''); set role authenticated;'

insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000009a1', 'owner9@lab.test', '{"full_name":"Lab Owner"}'),
  ('00000000-0000-0000-0000-0000000009b1', 'owner9@other-lab.test', '{"full_name":"Other Owner"}');

:as_owner
insert into test.t9 values ('lab', create_laboratory('Portal Lab', 'Europe/Budapest', 'EUR', 4));
insert into lab_invitations (laboratory_id, email, role) values (test.v9('lab'), 'tech9@lab.test', 'technician');
with x as (insert into clinics (laboratory_id, name) values (test.v9('lab'), 'Clinic One') returning id) insert into test.t9 select 'clinic', id from x;
with x as (insert into dentists (laboratory_id, clinic_id, full_name) values (test.v9('lab'), test.v9('clinic'), 'Dr. One') returning id) insert into test.t9 select 'd1', id from x;
with x as (insert into dentists (laboratory_id, clinic_id, full_name) values (test.v9('lab'), test.v9('clinic'), 'Dr. Two') returning id) insert into test.t9 select 'd2', id from x;
insert into test.t9 select 'cat', id from prosthetic_categories where laboratory_id = test.v9('lab') and name = 'Zirconia crowns';

-- Invitations: one before sign-up (linked by the sign-up trigger), one for an existing login.
select invite_dentist(test.v9('d1'), 'Dent1@Clinic.test');
reset role;
insert into auth.users (id, email, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000009a2', 'tech9@lab.test', '{"full_name":"Tess Tech"}'),
  ('00000000-0000-0000-0000-0000000009d1', 'dent1@clinic.test', '{"full_name":"Dr. One"}'),
  ('00000000-0000-0000-0000-0000000009d2', 'dent2@clinic.test', '{"full_name":"Dr. Two"}');
select test.eq((select count(*) from dentist_accounts where user_id = '00000000-0000-0000-0000-0000000009d1')::int, 1, 'invitation linked on sign-up (email matched case-insensitively)');
select test.eq((select count(*) from laboratory_memberships where user_id = '00000000-0000-0000-0000-0000000009d1')::int, 0, 'a dentist is never a laboratory member');
:as_owner
select invite_dentist(test.v9('d2'), 'dent2@clinic.test');
select test.eq((select count(*) from dentist_accounts where dentist_id = test.v9('d2'))::int, 1, 'existing login linked when invited');
select test.throws(format('select invite_dentist(%L, %L)', test.v9('d1'), 'not-an-email'), 'valid email');

-- A case the laboratory registers by hand for Dr. Two (dentist participation is optional).
insert into test.t9 values ('caseD2', create_case(test.v9('lab'), jsonb_build_object('patient_reference', 'P-200', 'clinic_id', test.v9('clinic'),
  'dentist_id', test.v9('d2'), 'category_id', test.v9('cat'), 'due_date', (current_date + 10)::text, 'selling_price', 99, 'notes', 'internal bench note')));

-- ── Dentist 1: no direct table access at all ────────────────
:as_dent1
select test.eq((select count(*) from cases)::int, 0, 'dentist reads no cases table rows');
select test.eq((select count(*) from patients)::int, 0, 'dentist reads no patients');
select test.eq((select count(*) from case_financials)::int, 0, 'dentist reads no prices');
select test.eq((select count(*) from trays)::int, 0, 'dentist reads no trays');
select test.eq((select count(*) from technicians)::int, 0, 'dentist reads no technicians');
select test.eq((select count(*) from case_notes)::int, 0, 'dentist reads no internal notes');
select test.eq((select count(*) from case_messages)::int, 0, 'dentist reads no message rows directly');
select test.eq((select count(*) from case_requests)::int, 0, 'dentist reads no request rows directly');
select test.eq((select count(*) from invoices)::int, 0, 'dentist reads no invoices');
select test.throws($$insert into case_messages (laboratory_id, case_id, author_side, body) values (gen_random_uuid(), gen_random_uuid(), 'dentist', 'x')$$, 'permission denied');
select test.eq(jsonb_array_length(dentist_portal()->'cases'), 0, 'portal: no cases yet (Dr. Two''s case is not visible)');
select test.throws(format('select dentist_case(%L)', test.v9('caseD2')), 'Case not found');
select test.throws(format('select post_case_message(%L, %L)', test.v9('caseD2'), 'hello'), 'Case not found');
select test.throws(format('select invite_dentist(%L, %L)', test.v9('d1'), 'x@y.test'), 'Administrator permission');

-- Submit a request; the same submission twice creates one request.
insert into test.t9 values ('key', gen_random_uuid());
insert into test.t9 values ('req', submit_case_request(test.v9('d1'), jsonb_build_object('patient_reference', 'P-100', 'category_id', test.v9('cat'),
  'requested_due_date', (current_date + 7)::text, 'instructions', 'Shade A2, please call before glazing.'), test.v9('key')));
select test.eq(submit_case_request(test.v9('d1'), jsonb_build_object('patient_reference', 'P-100', 'category_id', test.v9('cat')), test.v9('key')), test.v9('req'), 'duplicate submission returns the first request');
select test.throws(format('select submit_case_request(%L, %L::jsonb)', test.v9('d2'), '{"patient_reference":"X","work_description":"crown"}'), 'Not allowed');
select test.throws(format('select submit_case_request(%L, %L::jsonb)', test.v9('d1'), '{"patient_reference":"X"}'), 'type of work');
select test.throws(format('select submit_case_request(%L, %L::jsonb)', test.v9('d1'), jsonb_build_object('patient_reference','X','work_description','crown','requested_due_date', (current_date - 1)::text)), 'in the past');
select test.eq(jsonb_array_length(dentist_portal()->'requests'), 1, 'portal lists the pending request');
select test.throws(format('select accept_case_request(%L, %L::jsonb)', test.v9('req'), '{}'), 'Not a member');
select test.throws(format('select decline_case_request(%L, %L)', test.v9('req'), 'no'), 'Administrator permission');

-- ── Laboratory accepts ──────────────────────────────────────
:as_owner
select test.eq((select count(*) from case_requests where laboratory_id = test.v9('lab') and status = 'submitted')::int, 1, 'lab sees the request');
select test.eq((select count(*) from notifications where title like 'New request from Dr. One%')::int, 1, 'admins are notified of the request');
insert into test.t9 values ('case1', accept_case_request(test.v9('req'), jsonb_build_object('patient_reference', 'P-100', 'category_id', test.v9('cat'),
  'due_date', (current_date + 7)::text, 'selling_price', 150)));
select test.eq((select dentist_id from cases where id = test.v9('case1')), test.v9('d1'), 'accepted case belongs to the requesting dentist');
select test.throws(format('select accept_case_request(%L, %L::jsonb)', test.v9('req'), '{}'), 'already been handled');
select test.eq((select count(*) from case_messages where case_id = test.v9('case1') and author_side = 'dentist')::int, 1, 'dentist instructions travel with the case');
select post_case_message(test.v9('case1'), 'Internal: check the margin on 21', 'internal');
select post_case_message(test.v9('case1'), 'Is the preparation shoulder or chamfer?', 'shared', 'question');

:as_tech9
select test.eq((select count(*) from case_messages where case_id = test.v9('case1'))::int, 3, 'technician sees all case messages');
select post_case_message(test.v9('case1'), 'Tech internal note', 'internal');

-- ── Dentist 1 sees their case, shared messages only, no internal data ──
:as_dent1
select test.eq(jsonb_array_length(dentist_portal()->'cases'), 1, 'portal shows exactly the dentist''s own case');
select test.eq(dentist_portal()->'cases'->0->>'status', 'received', 'simplified status: received');
select test.eq((dentist_portal()->'cases'->0->>'question_open')::boolean, true, 'open question flagged');
select test.eq((dentist_portal()->'cases'->0->>'unread')::int, 1, 'one unread laboratory message');
select test.eq(jsonb_array_length(dentist_case(test.v9('case1'))->'messages'), 2, 'only shared messages are returned');
select test.eq((select count(*) from jsonb_array_elements(dentist_case(test.v9('case1'))->'messages') m where m->>'body' ilike '%internal%')::int, 0, 'internal notes never reach the dentist');
select test.eq(dentist_case(test.v9('case1')) ? 'technician', false, 'no technician in dentist view');
select test.eq(dentist_case(test.v9('case1')) ? 'selling_price', false, 'no price in dentist view');
select test.eq(dentist_case(test.v9('case1'))::text ilike '%tray%', false, 'no tray in dentist view');
select post_case_message(test.v9('case1'), 'Chamfer, thanks.', 'internal', 'due_date_change'); -- visibility/kind are forced for dentists
select test.eq((dentist_portal()->'cases'->0->>'question_open')::boolean, false, 'reply closes the question');
select mark_case_messages_read(test.v9('case1'));
select test.eq((dentist_portal()->'cases'->0->>'unread')::int, 0, 'read marker clears unread');

:as_owner
select test.eq((select visibility || '/' || kind from case_messages where body = 'Chamfer, thanks.'), 'shared/message', 'dentist message stored as shared');
select test.eq((select count(*) from notifications where title like 'Dentist replied on%')::int, 1, 'admin notified of the dentist''s reply');
select move_case_stage(test.v9('case1'), (select id from production_stages where laboratory_id = test.v9('lab') order by position offset 1 limit 1));

:as_dent1
select test.eq(dentist_portal()->'cases'->0->>'status', 'in_production', 'internal stage shown as "in production"');
select test.eq(dentist_case(test.v9('case1'))->'timeline'->1->>'status', 'in_production', 'timeline records the milestone');

-- ── Dentist 2 cannot see Dentist 1's case; another laboratory sees nothing ──
:as_dent2
select test.eq(jsonb_array_length(dentist_portal()->'cases'), 1, 'Dr. Two sees only the case registered for them');
select test.throws(format('select dentist_case(%L)', test.v9('case1')), 'Case not found');
select test.throws(format('select withdraw_case_request(%L)', test.v9('req')), 'Request not found');

:as_other
select test.eq((select count(*) from case_requests)::int, 0, 'other laboratory sees no requests');
select test.eq((select count(*) from case_messages)::int, 0, 'other laboratory sees no messages');
select test.eq((select count(*) from dentist_accounts)::int, 0, 'other laboratory sees no dentist accounts');
select test.throws(format('select dentist_case(%L)', test.v9('case1')), 'Case not found');
select test.throws(format('select post_case_message(%L, %L)', test.v9('case1'), 'hi'), 'Case not found');
select test.throws(format('select set_dentist_access(%L, false)', test.v9('d1')), 'Administrator permission');

-- ── Removing access takes effect immediately ────────────────
:as_owner
select set_dentist_access(test.v9('d1'), false);
:as_dent1
select test.eq(jsonb_array_length(dentist_portal()->'accounts'), 0, 'removed dentist has no portal access');
select test.throws(format('select dentist_case(%L)', test.v9('case1')), 'Case not found');

-- Signed-out callers cannot use any portal function.
reset role;
select test.eq(has_function_privilege('anon', 'public.dentist_portal()', 'execute'), false, 'anon cannot call dentist_portal');
select test.eq(has_function_privilege('anon', 'public.submit_case_request(uuid, jsonb, uuid)', 'execute'), false, 'anon cannot submit requests');
select test.eq(has_function_privilege('authenticated', 'public._link_dentist_invitations(uuid, text)', 'execute'), false, 'internal linking helper is not callable');
\echo 'dentist portal ok'
