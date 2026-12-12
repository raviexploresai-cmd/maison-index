\set ON_ERROR_STOP 0
insert into auth.users (id, email) values ('11111111-1111-1111-1111-111111111111','a@x.test'), ('22222222-2222-2222-2222-222222222222','b@x.test');
select count(*) as users_created_by_trigger from public.users;
-- user A writes a private note and bookmark
set role authenticated; set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
insert into research_notes (body) values ('A private');
insert into bookmarks (target_type, target_id) values ('designer','rei-kawakubo');
select count(*) as a_sees_own_notes from research_notes;
-- A tries to make themselves admin
update public.users set role='admin' where id = auth.uid();
-- A tries to write catalogue
insert into fashion_houses (slug,name) values ('fake','Fake');
reset role;
select role as a_role_after_attempt from public.users where email='a@x.test';
-- user B cannot see A's note or bookmark
set role authenticated; set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
select count(*) as b_sees_a_notes from research_notes;
select count(*) as b_sees_a_bookmarks from bookmarks;
update research_notes set body='hacked';
reset role;
select body as note_body_after_b_update from research_notes;
-- anonymous
set role anon; reset request.jwt.claim.sub;
select count(*) as anon_sees_notes from research_notes;
select count(*) as anon_reads_settings from app_settings;
reset role;
-- admin
update public.users set role='admin' where email='b@x.test';
set role authenticated; set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
insert into fashion_houses (slug,name) values ('admin-test','Admin Test');
select count(*) as admin_sees_a_notes from research_notes;
reset role;
select count(*) as houses from fashion_houses;
