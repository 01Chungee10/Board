-- READ ONLY. Run after applying the separate Kyowon migration.
-- This verifies deployed grants/RLS metadata without creating test questions or Auth users.
with checks(name,passed) as (
  select 'all_four_public_tables_have_rls',
    (select count(*)=4 and bool_and(c.relrowsecurity)
     from pg_class c join pg_namespace n on n.oid=c.relnamespace
     where n.nspname='public' and c.relname in
       ('kyowon_hrd_rooms','kyowon_hrd_questions','kyowon_hrd_replies','kyowon_hrd_reactions'))
  union all select 'anonymous_read_questions',has_table_privilege('anon','public.kyowon_hrd_questions','SELECT')
  union all select 'anonymous_read_answers',has_table_privilege('anon','public.kyowon_hrd_replies','SELECT')
  union all select 'anonymous_cannot_register_questions',not has_table_privilege('anon','public.kyowon_hrd_questions','INSERT')
  union all select 'anonymous_cannot_register_answers',not has_table_privilege('anon','public.kyowon_hrd_replies','INSERT')
  union all select 'authenticated_can_register_questions',has_table_privilege('authenticated','public.kyowon_hrd_questions','INSERT')
  union all select 'authenticated_can_register_answers',has_table_privilege('authenticated','public.kyowon_hrd_replies','INSERT')
  union all select 'participant_cannot_edit_questions',not has_any_column_privilege('authenticated','public.kyowon_hrd_questions','UPDATE')
  union all select 'participant_cannot_delete_questions',not has_table_privilege('authenticated','public.kyowon_hrd_questions','DELETE')
  union all select 'participant_cannot_edit_answers',not has_any_column_privilege('authenticated','public.kyowon_hrd_replies','UPDATE')
  union all select 'participant_cannot_delete_answers',not has_table_privilege('authenticated','public.kyowon_hrd_replies','DELETE')
  union all select 'authorship_schema_not_public',not has_schema_privilege('anon','kyowon_private','USAGE') and not has_schema_privilege('authenticated','kyowon_private','USAGE')
  union all select 'question_authors_not_client_readable',not has_table_privilege('authenticated','kyowon_private.question_authors','SELECT')
  union all select 'answer_authors_not_client_readable',not has_table_privilege('authenticated','kyowon_private.reply_authors','SELECT')
  union all select 'facilitator_roles_not_client_writable',not has_table_privilege('authenticated','kyowon_private.facilitators','INSERT') and not has_table_privilege('authenticated','kyowon_private.facilitators','UPDATE')
  union all select 'expected_rls_policy_count',
    (select count(*)=8 from pg_policies where schemaname='public' and tablename in
      ('kyowon_hrd_rooms','kyowon_hrd_questions','kyowon_hrd_replies','kyowon_hrd_reactions'))
  union all select 'server_guard_triggers_enabled',
    (select count(*)=6 and bool_and(t.tgenabled<>'D') from pg_trigger t
     join pg_class c on c.oid=t.tgrelid join pg_namespace n on n.oid=c.relnamespace
     where n.nspname='public' and not t.tgisinternal and c.relname in
       ('kyowon_hrd_questions','kyowon_hrd_replies','kyowon_hrd_reactions'))
)
select bool_and(passed) as all_passed,jsonb_object_agg(name,passed) as checks from checks;
