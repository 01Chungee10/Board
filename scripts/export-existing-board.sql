-- READ ONLY. Run in the existing Board project's SQL editor.
-- Download the result privately; never commit the returned records to Git.
-- Includes visible and hidden questions and every answer/reaction, without a display limit.
select jsonb_build_object(
  'project_ref','ovhhiwntyoqwqyphoqga',
  'captured_at_utc',current_timestamp,
  'scope','Existing Board before adding separate Kyowon HRD page',
  'counts',jsonb_build_object(
    'meeting_sessions',(select count(*) from public.meeting_sessions),
    'meeting_posts',(select count(*) from public.meeting_posts),
    'open_posts',(select count(*) from public.meeting_posts where status='open'),
    'hidden_posts',(select count(*) from public.meeting_posts where status='hidden'),
    'meeting_replies',(select count(*) from public.meeting_replies),
    'meeting_reactions',(select count(*) from public.meeting_reactions),
    'meeting_members',(select count(*) from public.meeting_members),
    'meeting_post_authors',(select count(*) from public.meeting_post_authors),
    'meeting_reply_authors',(select count(*) from public.meeting_reply_authors)
  ),
  'tables',jsonb_build_object(
    'meeting_sessions',(select coalesce(jsonb_agg(to_jsonb(t) order by t.id),'[]'::jsonb) from public.meeting_sessions t),
    'meeting_posts',(select coalesce(jsonb_agg(to_jsonb(t) order by t.id),'[]'::jsonb) from public.meeting_posts t),
    'meeting_replies',(select coalesce(jsonb_agg(to_jsonb(t) order by t.id),'[]'::jsonb) from public.meeting_replies t),
    'meeting_reactions',(select coalesce(jsonb_agg(to_jsonb(t) order by t.post_id,t.user_id),'[]'::jsonb) from public.meeting_reactions t),
    'meeting_members',(select coalesce(jsonb_agg(to_jsonb(t) order by t.user_id),'[]'::jsonb) from public.meeting_members t),
    'meeting_post_authors',(select coalesce(jsonb_agg(to_jsonb(t) order by t.post_id),'[]'::jsonb) from public.meeting_post_authors t),
    'meeting_reply_authors',(select coalesce(jsonb_agg(to_jsonb(t) order by t.reply_id),'[]'::jsonb) from public.meeting_reply_authors t)
  )
) as board_preservation_snapshot;
