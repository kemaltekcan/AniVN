-- AniVN - Adım 28: Her kullanıcının en fazla 30 bildirimi saklanır
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-027 çalıştırılmış olmalı (009 şart). Uygulama koduyla birlikte güncellenmesi gerekmez; sadece ekranda en fazla 30 bildirim görünür.
--
-- Neler değişir:
--   * Yeni bildirim eklenince, o kişinin en yeni 30 bildirimi dışındakiler veritabanından SİLİNİR (31. gelince en eski gider).
--   * Şu an 30'dan fazla bildirimi olanlar bu dosya çalışınca bir kez temizlenir (en yeni 30 kalır).
--   * my_notifications(): liste en yeni 30 bildirimi gösterir (eskiden 50).
--   * Dikkat: bir kullanıcıya 30'dan fazla bildirim, o kişi hiç bakmadan gelirse en eskiler okunmadan silinir. Bu kasıtlı bir karardır.
--   * Takip/beğeni/yorum geri alınca bildirimin silinmesi ve diğer kurallar aynen sürer.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

-- ============================================================
-- 1) Yeni bildirim eklenince eski fazlaları sil
-- ============================================================
create or replace function public.trim_old_notifications()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.notifications
  where id in (
    select n.id
    from public.notifications n
    where n.recipient_id = new.recipient_id
    order by n.created_at desc, n.id desc
    offset 30
  );
  return null;
end;
$$;

revoke all on function public.trim_old_notifications() from public, anon, authenticated;

drop trigger if exists notifications_trim_old on public.notifications;
create trigger notifications_trim_old after insert on public.notifications
  for each row execute function public.trim_old_notifications();

-- ============================================================
-- 2) Şu an 30'dan fazlası olanları bir kez temizle
-- ============================================================
delete from public.notifications
where id in (
  select ranked.id
  from (
    select n.id,
           row_number() over (partition by n.recipient_id order by n.created_at desc, n.id desc) as rank_no
    from public.notifications n
  ) ranked
  where ranked.rank_no > 30
);

-- ============================================================
-- 3) Liste en yeni 30 bildirimi gösterir (009'daki tanımın aynısı, sadece limit 30)
-- ============================================================
create or replace function public.my_notifications()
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
  limit 30;
$$;

-- Kontroller:
-- 1) Tetikleyici kurulu mu? (true)
-- select exists (select 1 from pg_trigger where tgname = 'notifications_trim_old' and tgrelid = 'public.notifications'::regclass);
-- 2) Kimsenin 30'dan fazla bildirimi kalmadı mı? (hiç satır dönmemeli)
-- select recipient_id, count(*) from public.notifications group by recipient_id having count(*) > 30;
-- 3) Liste fonksiyonu 30'a düştü mü? (true)
-- select pg_get_functiondef('public.my_notifications'::regproc) like '%limit 30%';
