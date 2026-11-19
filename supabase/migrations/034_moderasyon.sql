-- AniVN - Adım 34: moderasyon (moderatör rolü, içerik silme, yazma yasağı, moderasyon kaydı)
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-033 çalıştırılmış olmalı. UYGULAMA KODUNU GÜNCELLEMEDEN ÖNCE ÇALIŞTIR.
--
-- Neler eklenir:
--   * moderators: moderatör listesi. Uygulamadan EKLENEMEZ/OKUNAMAZ; sadece Supabase panelinden (Table Editor
--     ya da SQL Editor) kişi eklenir. Kişi kendi kendini moderatör yapamaz.
--   * user_bans: yazma yasağı (1 / 7 / 30 gün ya da kalıcı). Yasaklı kişi giriş yapar, okur, puan verir, beğenir, takip eder;
--     ama gönderi, yorum, mesaj, inceleme metni yazamaz; ad, biyografi ve profil fotoğrafını değiştiremez.
--   * moderation_actions: her moderasyon işleminin kaydı (kim, kime, ne, ne zaman, sebep, içeriğin o anki metni).
--   * Moderatör işlemleri SADECE şu fonksiyonlarla yapılır; her biri ilk iş "çağıran moderatör mü?" diye SUNUCUDA doğrular:
--       moderate_content(...)  gönderi / inceleme metni / yorum sil + (isteğe bağlı) yazarı yasakla
--       moderate_user(...)     biyografi temizle, profil fotoğrafını kaldır, yasak koy / kaldır
--       is_moderator(), moderation_user_status(), my_ban_status()  durum sorguları
--   * Yazma yasağını veritabanı zorlar (tetikleyiciler); arayüz sadece gösterir. Hata metni: 'writing_banned'.
--
-- Bilinçli kararlar:
--   * İnceleme silinince sadece METNİ silinir, listedeki eser ve puan kalır; incelemenin beğeni ve yorumları da silinir.
--   * Gönderi ya da profil fotoğrafı silinince dosya SQL ile silinmez (kural 17); haftalık sahipsiz dosya temizliği
--     (clean-orphan-files) siler. Şikayet kaydında geçen görsel adresi o temizlikte korunur (kanıt), istersen panelden elle sil.
--   * Moderatöre, kendine ve başka moderatöre işlem uygulanamaz.
--   * Yasak sebebi yasaklı kişiye gösterilir (my_ban_status). Süresi dolan yasak satırı tabloda kalır ama etkisizdir.
--   * Moderasyon kaydı hesap silinince (cascade) o kişiyle birlikte silinir, tıpkı şikayetler gibi. Otomatik temizlik EKLENMEDİ.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

-- ============================================================
-- 1) Tablolar (kasıtlı olarak hiçbir kural ve yetki yok: uygulama doğrudan okuyamaz/yazamaz)
-- ============================================================
create table if not exists public.moderators (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  granted_at timestamptz not null default now()
);
alter table public.moderators enable row level security;

create table if not exists public.user_bans (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  banned_until timestamptz,                 -- süreli yasakta bitiş zamanı; kalıcıysa boş
  is_permanent boolean not null default false,
  reason text not null,
  banned_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint user_bans_end_defined check (
    (is_permanent and banned_until is null) or (not is_permanent and banned_until is not null)
  )
);
alter table public.user_bans enable row level security;

create table if not exists public.moderation_actions (
  id uuid primary key default gen_random_uuid(),
  moderator_id uuid references public.profiles (id) on delete set null,
  target_user_id uuid not null references public.profiles (id) on delete cascade,
  action text not null check (action in (
    'delete_post', 'delete_review', 'delete_post_comment', 'delete_review_comment',
    'clear_bio', 'clear_avatar', 'ban', 'lift_ban'
  )),
  target_kind text,                          -- post, review, post_comment, review_comment; kişi işlemlerinde boş
  target_id uuid,
  ban_duration text check (ban_duration in ('1d', '7d', '30d', 'permanent')),
  reason text not null,
  content_snapshot text not null default '', -- silinen metin (içerik silinse bile ne olduğu görülsün)
  created_at timestamptz not null default now()
);
create index if not exists moderation_actions_target_index on public.moderation_actions (target_user_id, created_at desc);
alter table public.moderation_actions enable row level security;

-- ============================================================
-- 2) Yetki ve durum fonksiyonları
-- ============================================================
-- Ben moderatör müyüm? Sadece kendi durumumu söyler, başkası için sorgulanamaz.
create or replace function public.is_moderator()
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (select 1 from public.moderators m where m.user_id = (select auth.uid()));
$$;
revoke all on function public.is_moderator() from public, anon;
grant execute on function public.is_moderator() to authenticated;

-- Verilen kişi moderatör mü? Sadece diğer fonksiyonlar çağırır (uygulama çağıramaz).
create or replace function public.is_moderator_id(p_user_id uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (select 1 from public.moderators m where m.user_id = p_user_id);
$$;
revoke all on function public.is_moderator_id(uuid) from public, anon, authenticated;

-- Ben şu an yazma yasaklı mıyım? Tetikleyiciler çağırır.
create or replace function public.is_writing_banned()
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.user_bans b
    where b.user_id = (select auth.uid())
      and (b.is_permanent or b.banned_until > now())
  );
$$;
revoke all on function public.is_writing_banned() from public, anon;
grant execute on function public.is_writing_banned() to authenticated;

-- Kendi yasak durumum (yasak yoksa satır dönmez). Sebep yasaklı kişiye gösterilir.
drop function if exists public.my_ban_status();
create function public.my_ban_status()
returns table (is_permanent boolean, banned_until timestamptz, reason text)
language sql security definer set search_path = '' stable as $$
  select b.is_permanent, b.banned_until, b.reason
  from public.user_bans b
  where b.user_id = (select auth.uid())
    and (b.is_permanent or b.banned_until > now());
$$;
revoke all on function public.my_ban_status() from public, anon;
grant execute on function public.my_ban_status() to authenticated;

-- Moderatörün bir kişi hakkında göreceği durum: o kişi moderatör mü, yasaklı mı. Moderatör olmayan çağıramaz.
drop function if exists public.moderation_user_status(uuid);
create function public.moderation_user_status(p_user_id uuid)
returns table (is_moderator boolean, is_banned boolean, is_permanent boolean, banned_until timestamptz, reason text)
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
    public.is_moderator_id(p_user_id),
    (b.user_id is not null and (b.is_permanent or b.banned_until > now())),
    coalesce(b.is_permanent, false),
    b.banned_until,
    coalesce(b.reason, '')
  from (select 1) as one
  left join public.user_bans b on b.user_id = p_user_id;
end;
$$;
revoke all on function public.moderation_user_status(uuid) from public, anon;
grant execute on function public.moderation_user_status(uuid) to authenticated;

-- ============================================================
-- 3) Yazma yasağını zorlayan tetikleyiciler
--    Yasaklı kişi gönderi, gönderi/inceleme yorumu, mesaj yazamaz; ad, biyografi ve fotoğrafını değiştiremez.
--    Listeden puan vermek, beğenmek, takip etmek serbest. Hata metni: 'writing_banned'
-- ============================================================
create or replace function public.block_writing_when_banned()
returns trigger language plpgsql set search_path = '' as $$
begin
  if public.is_writing_banned() then
    raise exception 'writing_banned';
  end if;
  return new;
end;
$$;
revoke all on function public.block_writing_when_banned() from public, anon, authenticated;

drop trigger if exists posts_block_when_banned on public.posts;
create trigger posts_block_when_banned before insert on public.posts
  for each row execute function public.block_writing_when_banned();

drop trigger if exists post_comments_block_when_banned on public.post_comments;
create trigger post_comments_block_when_banned before insert on public.post_comments
  for each row execute function public.block_writing_when_banned();

drop trigger if exists review_comments_block_when_banned on public.review_comments;
create trigger review_comments_block_when_banned before insert on public.review_comments
  for each row execute function public.block_writing_when_banned();

-- Mesaj isteği (start_message_request) de messages tablosuna yazdığı için bu tetikleyiciye takılır; işlem geri alınır.
drop trigger if exists messages_block_when_banned on public.messages;
create trigger messages_block_when_banned before insert on public.messages
  for each row execute function public.block_writing_when_banned();

-- Sadece ad, biyografi ya da fotoğraf kolonları değiştirilirken çalışır (nick, cinsiyet vb. etkilenmez).
drop trigger if exists profiles_block_when_banned on public.profiles;
create trigger profiles_block_when_banned before update of display_name, bio, avatar_path on public.profiles
  for each row execute function public.block_writing_when_banned();

-- İnceleme: yasaklı kişi listesine eser ekleyip PUAN verebilir, ama inceleme METNİ yazamaz/değiştiremez.
-- İncelemesini boşaltmak (silmek) serbesttir.
create or replace function public.block_review_writing_when_banned()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.review <> ''
     and (tg_op = 'INSERT' or new.review is distinct from old.review)
     and public.is_writing_banned() then
    raise exception 'writing_banned';
  end if;
  return new;
end;
$$;
revoke all on function public.block_review_writing_when_banned() from public, anon, authenticated;

drop trigger if exists library_entries_block_review_when_banned on public.library_entries;
create trigger library_entries_block_review_when_banned before insert or update on public.library_entries
  for each row execute function public.block_review_writing_when_banned();

-- ============================================================
-- 4) Yasak koyma (sadece diğer fonksiyonlar çağırır)
--    Kişinin mevcut yasağı varsa yenisiyle DEĞİŞTİRİLİR.
-- ============================================================
create or replace function public.apply_writing_ban(p_moderator_id uuid, p_user_id uuid, p_duration text, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_banned_until timestamptz;
begin
  if p_duration = '1d' then
    v_banned_until := now() + interval '1 day';
  elsif p_duration = '7d' then
    v_banned_until := now() + interval '7 days';
  elsif p_duration = '30d' then
    v_banned_until := now() + interval '30 days';
  elsif p_duration = 'permanent' then
    v_banned_until := null;
  else
    raise exception 'invalid_ban_duration';
  end if;

  insert into public.user_bans (user_id, banned_until, is_permanent, reason, banned_by)
  values (p_user_id, v_banned_until, p_duration = 'permanent', p_reason, p_moderator_id)
  on conflict (user_id) do update set
    banned_until = excluded.banned_until,
    is_permanent = excluded.is_permanent,
    reason = excluded.reason,
    banned_by = excluded.banned_by,
    created_at = now();

  insert into public.moderation_actions (moderator_id, target_user_id, action, ban_duration, reason)
  values (p_moderator_id, p_user_id, 'ban', p_duration, p_reason);
end;
$$;
revoke all on function public.apply_writing_ban(uuid, uuid, text, text) from public, anon, authenticated;

-- ============================================================
-- 5) İçerik moderasyonu: gönderi / inceleme / yorum sil ve/veya yazarı yasakla (tek işlemde, hepsi ya da hiçbiri)
--    p_target_kind: post, review, post_comment, review_comment
--    p_ban_duration: boş (yasak yok), '1d', '7d', '30d', 'permanent'
--    Hata metinleri: not_signed_in, not_moderator, invalid_reason, nothing_selected, invalid_ban_duration,
--                    invalid_target, target_not_found, own_content, target_is_moderator
-- ============================================================
create or replace function public.moderate_content(
  p_target_kind text, p_target_id uuid, p_delete_content boolean, p_ban_duration text, p_reason text
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_moderator_id uuid := auth.uid();
  v_reason text := btrim(coalesce(p_reason, ''));
  v_owner_id uuid;
  v_snapshot text;
begin
  if v_moderator_id is null then
    raise exception 'not_signed_in';
  end if;
  if not public.is_moderator() then
    raise exception 'not_moderator';
  end if;
  if char_length(v_reason) < 5 or char_length(v_reason) > 300 then
    raise exception 'invalid_reason';
  end if;
  if not coalesce(p_delete_content, false) and p_ban_duration is null then
    raise exception 'nothing_selected';
  end if;
  if p_ban_duration is not null and p_ban_duration not in ('1d', '7d', '30d', 'permanent') then
    raise exception 'invalid_ban_duration';
  end if;

  -- İçeriğin sahibini ve o anki metnini bul.
  if p_target_kind = 'post' then
    select x.user_id, x.body into v_owner_id, v_snapshot from public.posts x where x.id = p_target_id;
  elsif p_target_kind = 'review' then
    select e.user_id, e.review into v_owner_id, v_snapshot from public.library_entries e where e.id = p_target_id and e.review <> '';
  elsif p_target_kind = 'post_comment' then
    select c.user_id, c.body into v_owner_id, v_snapshot from public.post_comments c where c.id = p_target_id;
  elsif p_target_kind = 'review_comment' then
    select c.user_id, c.body into v_owner_id, v_snapshot from public.review_comments c where c.id = p_target_id;
  else
    raise exception 'invalid_target';
  end if;

  if v_owner_id is null then
    raise exception 'target_not_found';
  end if;
  if v_owner_id = v_moderator_id then
    raise exception 'own_content';
  end if;
  if public.is_moderator_id(v_owner_id) then
    raise exception 'target_is_moderator';
  end if;

  if coalesce(p_delete_content, false) then
    if p_target_kind = 'post' then
      delete from public.posts where id = p_target_id; -- beğeni ve yorumlar zincirleme silinir
    elsif p_target_kind = 'review' then
      -- Sadece metin silinir; eser ve puan listede kalır. Eski beğeni/yorumlar yeni bir incelemeye karışmasın diye silinir.
      delete from public.review_comments where library_entry_id = p_target_id;
      delete from public.review_likes where library_entry_id = p_target_id;
      update public.library_entries set review = '' where id = p_target_id;
    elsif p_target_kind = 'post_comment' then
      delete from public.post_comments where id = p_target_id;
    else
      delete from public.review_comments where id = p_target_id;
    end if;

    insert into public.moderation_actions (moderator_id, target_user_id, action, target_kind, target_id, reason, content_snapshot)
    values (v_moderator_id, v_owner_id, 'delete_' || p_target_kind, p_target_kind, p_target_id, v_reason, coalesce(v_snapshot, ''));
  end if;

  if p_ban_duration is not null then
    perform public.apply_writing_ban(v_moderator_id, v_owner_id, p_ban_duration, v_reason);
  end if;
end;
$$;
revoke all on function public.moderate_content(text, uuid, boolean, text, text) from public, anon;
grant execute on function public.moderate_content(text, uuid, boolean, text, text) to authenticated;

-- ============================================================
-- 6) Kişi moderasyonu: biyografi temizle, profil fotoğrafını kaldır, yasak koy ya da kaldır
--    Hata metinleri: moderate_content'tekilere ek olarak: conflicting_options (yasak koy + kaldır aynı anda), not_banned
-- ============================================================
create or replace function public.moderate_user(
  p_user_id uuid, p_clear_bio boolean, p_clear_avatar boolean, p_ban_duration text, p_lift_ban boolean, p_reason text
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_moderator_id uuid := auth.uid();
  v_reason text := btrim(coalesce(p_reason, ''));
  v_old_bio text;
begin
  if v_moderator_id is null then
    raise exception 'not_signed_in';
  end if;
  if not public.is_moderator() then
    raise exception 'not_moderator';
  end if;
  if char_length(v_reason) < 5 or char_length(v_reason) > 300 then
    raise exception 'invalid_reason';
  end if;
  if not coalesce(p_clear_bio, false) and not coalesce(p_clear_avatar, false)
     and p_ban_duration is null and not coalesce(p_lift_ban, false) then
    raise exception 'nothing_selected';
  end if;
  if p_ban_duration is not null and coalesce(p_lift_ban, false) then
    raise exception 'conflicting_options';
  end if;
  if p_ban_duration is not null and p_ban_duration not in ('1d', '7d', '30d', 'permanent') then
    raise exception 'invalid_ban_duration';
  end if;

  select p.bio into v_old_bio from public.profiles p where p.id = p_user_id;
  if not found then
    raise exception 'target_not_found';
  end if;
  if p_user_id = v_moderator_id then
    raise exception 'own_content';
  end if;
  if public.is_moderator_id(p_user_id) then
    raise exception 'target_is_moderator';
  end if;

  if coalesce(p_clear_bio, false) then
    update public.profiles set bio = '' where id = p_user_id;
    insert into public.moderation_actions (moderator_id, target_user_id, action, reason, content_snapshot)
    values (v_moderator_id, p_user_id, 'clear_bio', v_reason, coalesce(v_old_bio, ''));
  end if;

  if coalesce(p_clear_avatar, false) then
    -- Dosya haftalık sahipsiz dosya temizliğinde silinir (profil kaydında artık geçmez).
    update public.profiles set avatar_path = null where id = p_user_id;
    insert into public.moderation_actions (moderator_id, target_user_id, action, reason)
    values (v_moderator_id, p_user_id, 'clear_avatar', v_reason);
  end if;

  if coalesce(p_lift_ban, false) then
    delete from public.user_bans where user_id = p_user_id;
    if not found then
      raise exception 'not_banned';
    end if;
    insert into public.moderation_actions (moderator_id, target_user_id, action, reason)
    values (v_moderator_id, p_user_id, 'lift_ban', v_reason);
  end if;

  if p_ban_duration is not null then
    perform public.apply_writing_ban(v_moderator_id, p_user_id, p_ban_duration, v_reason);
  end if;
end;
$$;
revoke all on function public.moderate_user(uuid, boolean, boolean, text, boolean, text) from public, anon;
grant execute on function public.moderate_user(uuid, boolean, boolean, text, boolean, text) to authenticated;

-- ============================================================
-- 7) Kendini moderatör yapmak (SADECE panelden, SQL Editor'da; NICKIN yerine kendi nickini yaz, bir kez çalıştır):
--      insert into public.moderators (user_id)
--      select id from public.profiles where nick = 'NICKIN'
--      on conflict do nothing;
--    Moderatörlüğü almak için:
--      delete from public.moderators where user_id = (select id from public.profiles where nick = 'NICKIN');
-- ============================================================

-- Kontrol (hepsi true dönmeli; anon/authenticated tablolara doğrudan erişememeli):
-- select
--   to_regclass('public.moderators') is not null and to_regclass('public.user_bans') is not null
--     and to_regclass('public.moderation_actions') is not null as tablolar,
--   not has_table_privilege('authenticated', 'public.moderators', 'select') as moderators_kapali,
--   not has_table_privilege('authenticated', 'public.user_bans', 'select') as user_bans_kapali,
--   not has_table_privilege('authenticated', 'public.moderation_actions', 'select') as kayit_kapali,
--   not has_function_privilege('authenticated', 'public.is_moderator_id(uuid)', 'execute') as is_moderator_id_kapali,
--   not has_function_privilege('authenticated', 'public.apply_writing_ban(uuid, uuid, text, text)', 'execute') as apply_ban_kapali,
--   has_function_privilege('authenticated', 'public.moderate_content(text, uuid, boolean, text, text)', 'execute') as moderate_content_acik;
-- Tetikleyiciler (5 satır beklenir + inceleme tetikleyicisi):
-- select tgname from pg_trigger where tgname like '%block%when_banned' and not tgisinternal order by 1;
