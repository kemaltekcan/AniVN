-- AniVN - Adım 35: uygulama içi şikayet paneli (moderatör).
-- NOT: Orijinal dosya kayboldu; bu dosya 24.12.2026'da canlı veritabanındaki tanımlardan yeniden çıkarıldı.
-- Önce 001-034 çalıştırılmış olmalı. Tekrar çalıştırılabilir.

-- Bekleyen şikayet sayısı (aynı içeriğe gelen şikayetler tek sayılır).
create or replace function public.moderation_pending_report_count()
returns integer language plpgsql security definer set search_path = '' stable as $$
declare
  v_count integer;
begin
  if (select auth.uid()) is null then
    raise exception 'not_signed_in';
  end if;
  if not public.is_moderator() then
    raise exception 'not_moderator';
  end if;

  select count(*)::integer into v_count
  from (
    select 1 from public.reports r where not r.is_resolved group by r.target_kind, r.target_id
  ) g;
  return v_count;
end;
$$;
revoke all on function public.moderation_pending_report_count() from public, anon;
grant execute on function public.moderation_pending_report_count() to authenticated;

-- İçeriğe göre gruplanmış şikayetler (en yeni 100 grup).
drop function if exists public.moderation_report_groups(boolean);
create function public.moderation_report_groups(p_resolved boolean)
returns table (
  target_kind text, target_id uuid, reported_user_id uuid, reported_nick text, report_count integer,
  last_reported_at timestamptz, content_snapshot text, target_exists boolean, is_user_banned boolean, report_items jsonb
)
language plpgsql security definer set search_path = '' stable as $$
begin
  if (select auth.uid()) is null then
    raise exception 'not_signed_in';
  end if;
  if not public.is_moderator() then
    raise exception 'not_moderator';
  end if;

  return query
  select
    g.target_kind,
    g.target_id,
    g.reported_user_id,
    p.nick,
    g.report_count,
    g.last_reported_at,
    g.content_snapshot,
    case g.target_kind
      when 'user' then exists (select 1 from public.profiles x where x.id = g.target_id)
      when 'post' then exists (select 1 from public.posts x where x.id = g.target_id)
      when 'review' then exists (select 1 from public.library_entries x where x.id = g.target_id and x.review <> '')
      when 'post_comment' then exists (select 1 from public.post_comments x where x.id = g.target_id)
      when 'review_comment' then exists (select 1 from public.review_comments x where x.id = g.target_id)
      when 'message' then exists (select 1 from public.messages x where x.id = g.target_id)
      when 'conversation' then exists (select 1 from public.conversations x where x.id = g.target_id)
      else false
    end,
    exists (
      select 1 from public.user_bans b
      where b.user_id = g.reported_user_id and (b.is_permanent or b.banned_until > now())
    ),
    g.report_items
  from (
    select
      r.target_kind,
      r.target_id,
      r.reported_user_id,
      count(*)::integer as report_count,
      max(r.created_at) as last_reported_at,
      (array_agg(r.content_snapshot order by r.created_at desc))[1] as content_snapshot,
      jsonb_agg(
        jsonb_build_object(
          'reporter_nick', rp.nick,
          'reason', r.reason,
          'details', r.details,
          'created_at', r.created_at
        ) order by r.created_at desc
      ) as report_items
    from public.reports r
    join public.profiles rp on rp.id = r.reporter_id
    where r.is_resolved = p_resolved
    group by r.target_kind, r.target_id, r.reported_user_id
  ) g
  join public.profiles p on p.id = g.reported_user_id
  order by g.last_reported_at desc
  limit 100;
end;
$$;
revoke all on function public.moderation_report_groups(boolean) from public, anon;
grant execute on function public.moderation_report_groups(boolean) to authenticated;

-- Bir içeriğin tüm şikayetlerini çözüldü / bekliyor yapar.
create or replace function public.set_reports_resolved(p_target_kind text, p_target_id uuid, p_is_resolved boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'not_signed_in';
  end if;
  if not public.is_moderator() then
    raise exception 'not_moderator';
  end if;

  update public.reports r
  set is_resolved = p_is_resolved
  where r.target_kind = p_target_kind
    and r.target_id = p_target_id
    and r.is_resolved <> p_is_resolved;

  if not found then
    raise exception 'reports_not_found';
  end if;
end;
$$;
revoke all on function public.set_reports_resolved(text, uuid, boolean) from public, anon;
grant execute on function public.set_reports_resolved(text, uuid, boolean) to authenticated;
