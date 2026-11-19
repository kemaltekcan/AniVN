-- AniVN - Adım 6: bildirimler (takip, beğeni, yorum)
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-008 çalıştırılmış olmalı.
--
-- Kurallar:
--   * Bildirimleri uygulama değil, veritabanı tetikleyicileri üretir; kimse sahte bildirim gönderemez.
--   * Kendi içeriğine yaptığın beğeni ve yorum bildirim üretmez.
--   * Beğeni, takip ya da yorum geri alınınca ilgili bildirim de silinir (beğen/geri al ile bildirim şişirilemez).
--   * Mesajlar bildirim üretmez; onların alt menüde kendi okunmamış rozeti var.
--   * "Okundu" kişi bazlı tek zamanla tutulur: o zamandan yeni bildirimler okunmamıştır.
--
-- Bu dosya sunucuda çalıştırılmadan yazıldı; çalıştırınca hata alırsan mesajı olduğu gibi gönder.

-- ============================================================
-- 1) Bildirimler
-- ============================================================
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  actor_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('follow', 'post_like', 'post_comment', 'review_like', 'review_comment')),
  post_id uuid references public.posts (id) on delete cascade,
  library_entry_id uuid references public.library_entries (id) on delete cascade,
  comment_id uuid, -- yorum bildirimlerinde yorumun kimliği (yorum silinince bildirimi silmek için)
  created_at timestamptz not null default now(),
  -- Her bildirim türünün hangi alanları dolu olacağı sabit.
  constraint notifications_target_matches_kind check (
    (kind = 'follow' and post_id is null and library_entry_id is null and comment_id is null)
    or (kind = 'post_like' and post_id is not null and library_entry_id is null and comment_id is null)
    or (kind = 'post_comment' and post_id is not null and library_entry_id is null and comment_id is not null)
    or (kind = 'review_like' and library_entry_id is not null and post_id is null and comment_id is null)
    or (kind = 'review_comment' and library_entry_id is not null and post_id is null and comment_id is not null)
  )
);

create index notifications_recipient_index on public.notifications (recipient_id, created_at desc);
create index notifications_post_index on public.notifications (post_id) where post_id is not null;
create index notifications_library_entry_index on public.notifications (library_entry_id) where library_entry_id is not null;
create index notifications_comment_index on public.notifications (comment_id) where comment_id is not null;

-- ============================================================
-- 2) Bildirimleri en son ne zamana kadar gördüğümüz
-- ============================================================
create table public.notification_state (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  last_seen_at timestamptz not null
);

-- ============================================================
-- 3) Güvenlik: sadece kendi bildirimlerimi görürüm; yazma sadece tetikleyici ve fonksiyonlarla
-- ============================================================
alter table public.notifications enable row level security;
alter table public.notification_state enable row level security;

create policy "kendi bildirimlerimi gorurum"
  on public.notifications for select to authenticated
  using (recipient_id = (select auth.uid()));

create policy "kendi bildirim durumumu gorurum"
  on public.notification_state for select to authenticated
  using (user_id = (select auth.uid()));

grant select on public.notifications to authenticated;
grant select on public.notification_state to authenticated;

-- ============================================================
-- 4) Tetikleyiciler: takip
-- ============================================================
create function public.notify_new_follow()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (recipient_id, actor_id, kind)
  values (new.followed_id, new.follower_id, 'follow');
  return null;
end;
$$;

create function public.remove_follow_notification()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notifications
  where kind = 'follow' and actor_id = old.follower_id and recipient_id = old.followed_id;
  return null;
end;
$$;

create trigger follows_notify after insert on public.follows
  for each row execute function public.notify_new_follow();
create trigger follows_unnotify after delete on public.follows
  for each row execute function public.remove_follow_notification();

-- ============================================================
-- 5) Tetikleyiciler: gönderi beğenisi ve yorumu (kendi gönderine yaptığın sayılmaz)
-- ============================================================
create function public.notify_post_like()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (recipient_id, actor_id, kind, post_id)
  select p.user_id, new.user_id, 'post_like', new.post_id
  from public.posts p
  where p.id = new.post_id and p.user_id <> new.user_id;
  return null;
end;
$$;

create function public.remove_post_like_notification()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notifications
  where kind = 'post_like' and actor_id = old.user_id and post_id = old.post_id;
  return null;
end;
$$;

create function public.notify_post_comment()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (recipient_id, actor_id, kind, post_id, comment_id)
  select p.user_id, new.user_id, 'post_comment', new.post_id, new.id
  from public.posts p
  where p.id = new.post_id and p.user_id <> new.user_id;
  return null;
end;
$$;

create trigger post_likes_notify after insert on public.post_likes
  for each row execute function public.notify_post_like();
create trigger post_likes_unnotify after delete on public.post_likes
  for each row execute function public.remove_post_like_notification();
create trigger post_comments_notify after insert on public.post_comments
  for each row execute function public.notify_post_comment();

-- ============================================================
-- 6) Tetikleyiciler: inceleme beğenisi ve yorumu (kendi incelemene yaptığın sayılmaz)
-- ============================================================
create function public.notify_review_like()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (recipient_id, actor_id, kind, library_entry_id)
  select e.user_id, new.user_id, 'review_like', new.library_entry_id
  from public.library_entries e
  where e.id = new.library_entry_id and e.user_id <> new.user_id;
  return null;
end;
$$;

create function public.remove_review_like_notification()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notifications
  where kind = 'review_like' and actor_id = old.user_id and library_entry_id = old.library_entry_id;
  return null;
end;
$$;

create function public.notify_review_comment()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.notifications (recipient_id, actor_id, kind, library_entry_id, comment_id)
  select e.user_id, new.user_id, 'review_comment', new.library_entry_id, new.id
  from public.library_entries e
  where e.id = new.library_entry_id and e.user_id <> new.user_id;
  return null;
end;
$$;

create trigger review_likes_notify after insert on public.review_likes
  for each row execute function public.notify_review_like();
create trigger review_likes_unnotify after delete on public.review_likes
  for each row execute function public.remove_review_like_notification();
create trigger review_comments_notify after insert on public.review_comments
  for each row execute function public.notify_review_comment();

-- ============================================================
-- 7) Yorum silinince, hangi içeriğe ait olursa olsun, yorumun bildirimi de silinir
-- ============================================================
create function public.remove_comment_notification()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notifications where comment_id = old.id;
  return null;
end;
$$;

create trigger post_comments_unnotify after delete on public.post_comments
  for each row execute function public.remove_comment_notification();
create trigger review_comments_unnotify after delete on public.review_comments
  for each row execute function public.remove_comment_notification();

-- Tetikleyici fonksiyonlarını kimse doğrudan çağıramaz.
revoke all on function public.notify_new_follow() from public, anon, authenticated;
revoke all on function public.remove_follow_notification() from public, anon, authenticated;
revoke all on function public.notify_post_like() from public, anon, authenticated;
revoke all on function public.remove_post_like_notification() from public, anon, authenticated;
revoke all on function public.notify_post_comment() from public, anon, authenticated;
revoke all on function public.notify_review_like() from public, anon, authenticated;
revoke all on function public.remove_review_like_notification() from public, anon, authenticated;
revoke all on function public.notify_review_comment() from public, anon, authenticated;
revoke all on function public.remove_comment_notification() from public, anon, authenticated;

-- ============================================================
-- 8) Bildirim listesi: en yeni 50 bildirim, okunmamış işaretiyle
--    Çağıranın yetkisiyle çalışır; inceleme ve eser adı, kullanıcı o eseri görebiliyorsa gelir.
-- ============================================================
create function public.my_notifications()
returns table (
  notification_id uuid,
  kind text,
  created_at timestamptz,
  is_unread boolean,
  actor_id uuid,
  actor_nick text,
  actor_display_name text,
  actor_avatar_path text,
  post_body text,
  work_title text
)
language sql stable set search_path = '' as $$
  select
    n.id,
    n.kind,
    n.created_at,
    n.created_at > coalesce(
      (select s.last_seen_at from public.notification_state s where s.user_id = (select auth.uid())),
      '1970-01-01 00:00:00+00'
    ),
    actor.id,
    actor.nick,
    actor.display_name,
    actor.avatar_path,
    post.body,
    work.title
  from public.notifications n
  join public.profiles actor on actor.id = n.actor_id
  left join public.posts post on post.id = n.post_id
  left join public.library_entries entry on entry.id = n.library_entry_id
  left join public.works work on work.id = entry.work_id
  where n.recipient_id = (select auth.uid())
  order by n.created_at desc
  limit 50;
$$;

create function public.my_unread_notification_count()
returns integer language sql stable set search_path = '' as $$
  select count(*)::integer
  from public.notifications n
  where n.recipient_id = (select auth.uid())
    and n.created_at > coalesce(
      (select s.last_seen_at from public.notification_state s where s.user_id = (select auth.uid())),
      '1970-01-01 00:00:00+00'
    );
$$;

-- ============================================================
-- 9) Okundu işaretle: verilen zamana kadarki bildirimleri gördüm demek (geriye gitmez).
--    Ekran, gördüğü en yeni bildirimin zamanını gönderir; böylece liste yüklenirken gelen bildirim
--    yanlışlıkla okundu sayılmaz.
-- ============================================================
create function public.mark_notifications_seen(p_seen_until timestamptz)
returns void language sql security definer set search_path = '' as $$
  insert into public.notification_state as state (user_id, last_seen_at)
  values ((select auth.uid()), p_seen_until)
  on conflict (user_id) do update
    set last_seen_at = greatest(state.last_seen_at, excluded.last_seen_at);
$$;

revoke all on function public.my_notifications() from public, anon;
revoke all on function public.my_unread_notification_count() from public, anon;
revoke all on function public.mark_notifications_seen(timestamptz) from public, anon;
grant execute on function public.my_notifications() to authenticated;
grant execute on function public.my_unread_notification_count() to authenticated;
grant execute on function public.mark_notifications_seen(timestamptz) to authenticated;
