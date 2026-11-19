-- AniVN - Adım 7: şikayet ve engelleme
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-009 çalıştırılmış olmalı.
--
-- Engelleme kuralı (karşılıklı görünmezlik): iki taraf birbirinin profilini, gönderisini, incelemesini
-- ve yorumunu göremez; aramada birbirini bulamaz; birbirini takip edemez, mesaj isteği gönderemez.
-- Mevcut takipler silinir, mevcut sohbet gizlenir (engel kalkınca geri gelir).
--
-- Bunu mevcut güvenlik kurallarını değiştirmeden yapıyoruz: "restrictive" kurallar, eski kurallara
-- EK koşul olarak uygulanır. Beğeni ve yorum yazma kuralları zaten "içeriği görebiliyorsam" koşuluna bağlı olduğu
-- için, engellenen kişinin içeriğine beğeni ya da yorum da kendiliğinden kapanır.
--
-- Şikayetler `reports` tablosunda birikir; uygulamadan okunamaz, sadece Supabase panelinden
-- (Table Editor > reports) görülür. Şikayet anındaki metin `content_snapshot` sütununa kopyalanır;
-- içerik sonradan silinse bile ne denildiği görülebilir.
--
-- Bu dosya sunucuda çalıştırılmadan yazıldı; çalıştırınca hata alırsan mesajı olduğu gibi gönder.

-- ============================================================
-- 1) Engeller (okuma ve yazma sadece aşağıdaki fonksiyonlarla; tabloya doğrudan erişim yok)
-- ============================================================
create table public.blocks (
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint blocks_not_self check (blocker_id <> blocked_id)
);

create index blocks_blocked_index on public.blocks (blocked_id);

alter table public.blocks enable row level security;

-- ============================================================
-- 2) Ben ve verilen kişi arasında (hangi yönde olursa olsun) engel var mı?
--    Güvenlik kuralları bunu her satır için çağırır. Sadece "ben" ile karşılaştırır, başka iki kişinin
--    engelini sorgulatmaz.
-- ============================================================
create function public.is_blocked_with(p_user_id uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.blocks b
    where (b.blocker_id = (select auth.uid()) and b.blocked_id = p_user_id)
       or (b.blocker_id = p_user_id and b.blocked_id = (select auth.uid()))
  );
$$;

revoke all on function public.is_blocked_with(uuid) from public, anon;
grant execute on function public.is_blocked_with(uuid) to authenticated;

-- ============================================================
-- 3) Karşılıklı görünmezlik: eski kurallara ek (restrictive) kurallar
-- ============================================================
create policy "engelli kisinin profilini gormem"
  on public.profiles as restrictive for select to authenticated
  using (not public.is_blocked_with(id));

create policy "engelli kisinin gonderilerini gormem"
  on public.posts as restrictive for select to authenticated
  using (not public.is_blocked_with(user_id));

create policy "engelli kisinin gonderi yorumlarini gormem"
  on public.post_comments as restrictive for select to authenticated
  using (not public.is_blocked_with(user_id));

create policy "engelli kisinin liste kayitlarini gormem"
  on public.library_entries as restrictive for select to authenticated
  using (not public.is_blocked_with(user_id));

create policy "engelli kisinin inceleme yorumlarini gormem"
  on public.review_comments as restrictive for select to authenticated
  using (not public.is_blocked_with(user_id));

-- Takip satırı, iki ucundan biri engelliyse görünmez; engelli kişiyi takip edemem.
create policy "engelli kisiyle ilgili takipleri gormem"
  on public.follows as restrictive for select to authenticated
  using (not public.is_blocked_with(follower_id) and not public.is_blocked_with(followed_id));

create policy "engelli kisiyi takip edemem"
  on public.follows as restrictive for insert to authenticated
  with check (not public.is_blocked_with(followed_id));

-- Engelli kişiyle sohbet (ve dolayısıyla mesajlar) gizlenir; engel kalkınca geri gelir.
create policy "engelli kisiyle sohbeti gormem"
  on public.conversations as restrictive for select to authenticated
  using (
    not public.is_blocked_with(
      case when requester_id = (select auth.uid()) then recipient_id else requester_id end
    )
  );

-- Engelli kişiden gelen bildirimler gizlenir.
create policy "engelli kisinin bildirimlerini gormem"
  on public.notifications as restrictive for select to authenticated
  using (not public.is_blocked_with(actor_id));

-- ============================================================
-- 4) Mesaj isteği: engelli ise gönderilemez (009'daki tek karar noktası güncellenir)
-- ============================================================
create or replace function public.can_send_message_request(p_sender_id uuid, p_recipient_id uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select p_sender_id <> p_recipient_id
    and exists (select 1 from public.profiles where id = p_recipient_id)
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = p_sender_id and b.blocked_id = p_recipient_id)
         or (b.blocker_id = p_recipient_id and b.blocked_id = p_sender_id)
    );
$$;

-- ============================================================
-- 5) Engelle / engeli kaldır / engellediklerim
--    Hata durumunda şu metinlerden biriyle istisna fırlatır: not_signed_in, cannot_block_self, not_found
-- ============================================================
create function public.block_user(p_user_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
begin
  if v_me is null then
    raise exception 'not_signed_in';
  end if;
  if p_user_id = v_me then
    raise exception 'cannot_block_self';
  end if;
  if not exists (select 1 from public.profiles where id = p_user_id) then
    raise exception 'not_found';
  end if;

  insert into public.blocks (blocker_id, blocked_id) values (v_me, p_user_id)
  on conflict do nothing;

  -- Mevcut takipler iki yönde de silinir (takip bildirimleri de tetikleyiciyle silinir).
  delete from public.follows
  where (follower_id = v_me and followed_id = p_user_id)
     or (follower_id = p_user_id and followed_id = v_me);
end;
$$;

-- Engeli kaldırınca silinen takipler geri gelmez.
create function public.unblock_user(p_user_id uuid)
returns void language sql security definer set search_path = '' as $$
  delete from public.blocks
  where blocker_id = (select auth.uid()) and blocked_id = p_user_id;
$$;

-- Engellediğim kişilerin listesi. Engelli kişinin profili güvenlik kuralıyla gizli olduğu için
-- bu fonksiyon yetkili çalışır, ama sadece çağıranın kendi engellerini döndürür.
create function public.my_blocked_users()
returns table (user_id uuid, nick text, display_name text, avatar_path text)
language sql security definer set search_path = '' stable as $$
  select p.id, p.nick, p.display_name, p.avatar_path
  from public.blocks b
  join public.profiles p on p.id = b.blocked_id
  where b.blocker_id = (select auth.uid())
  order by b.created_at desc;
$$;

revoke all on function public.block_user(uuid) from public, anon;
revoke all on function public.unblock_user(uuid) from public, anon;
revoke all on function public.my_blocked_users() from public, anon;
grant execute on function public.block_user(uuid) to authenticated;
grant execute on function public.unblock_user(uuid) to authenticated;
grant execute on function public.my_blocked_users() to authenticated;

-- ============================================================
-- 6) Şikayetler (uygulamadan okunamaz; sadece panelden görülür)
-- ============================================================
create table public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reported_user_id uuid not null references public.profiles (id) on delete cascade, -- içeriğin sahibi
  target_kind text not null check (target_kind in ('user', 'post', 'review', 'post_comment', 'review_comment', 'message')),
  target_id uuid not null,
  context_id uuid, -- yorumda gönderi ya da inceleme, mesajda sohbet; yoksa boş
  reason text not null check (reason in ('spam', 'threat', 'insult', 'inappropriate', 'other')),
  details text not null default '' check (char_length(details) <= 300),
  content_snapshot text not null default '', -- şikayet anındaki metin (kullanıcı için nick)
  created_at timestamptz not null default now(),
  -- Aynı kişi aynı şeyi iki kez şikayet edemez.
  unique (reporter_id, target_kind, target_id)
);

create index reports_reported_user_index on public.reports (reported_user_id, created_at desc);

-- Kasıtlı olarak hiçbir kural ve yetki yok: uygulama bu tabloyu okuyamaz ya da doğrudan yazamaz.
alter table public.reports enable row level security;

-- ============================================================
-- 7) Şikayet et. Hata durumunda şu metinlerden biriyle istisna fırlatır:
--    not_signed_in, invalid_target, target_not_found, own_content, already_reported
-- ============================================================
create function public.report_content(p_target_kind text, p_target_id uuid, p_reason text, p_details text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_reporter_id uuid := auth.uid();
  v_reported_user_id uuid;
  v_context_id uuid;
  v_snapshot text;
begin
  if v_reporter_id is null then
    raise exception 'not_signed_in';
  end if;

  if p_target_kind = 'user' then
    select p.id, p.nick into v_reported_user_id, v_snapshot
    from public.profiles p where p.id = p_target_id;
  elsif p_target_kind = 'post' then
    select x.user_id, x.body into v_reported_user_id, v_snapshot
    from public.posts x where x.id = p_target_id;
  elsif p_target_kind = 'review' then
    select e.user_id, e.review into v_reported_user_id, v_snapshot
    from public.library_entries e where e.id = p_target_id;
  elsif p_target_kind = 'post_comment' then
    select c.user_id, c.body, c.post_id into v_reported_user_id, v_snapshot, v_context_id
    from public.post_comments c where c.id = p_target_id;
  elsif p_target_kind = 'review_comment' then
    select c.user_id, c.body, c.library_entry_id into v_reported_user_id, v_snapshot, v_context_id
    from public.review_comments c where c.id = p_target_id;
  elsif p_target_kind = 'message' then
    -- Sadece sohbetin tarafı olarak gördüğüm mesajı şikayet edebilirim.
    select m.sender_id, m.body, m.conversation_id into v_reported_user_id, v_snapshot, v_context_id
    from public.messages m
    join public.conversations c on c.id = m.conversation_id
    where m.id = p_target_id and v_reporter_id in (c.requester_id, c.recipient_id);
  else
    raise exception 'invalid_target';
  end if;

  if v_reported_user_id is null then
    raise exception 'target_not_found';
  end if;
  if v_reported_user_id = v_reporter_id then
    raise exception 'own_content';
  end if;

  insert into public.reports (reporter_id, reported_user_id, target_kind, target_id, context_id, reason, details, content_snapshot)
  values (v_reporter_id, v_reported_user_id, p_target_kind, p_target_id, v_context_id, p_reason, btrim(p_details), coalesce(v_snapshot, ''))
  on conflict (reporter_id, target_kind, target_id) do nothing;

  if not found then
    raise exception 'already_reported';
  end if;
end;
$$;

revoke all on function public.report_content(text, uuid, text, text) from public, anon;
grant execute on function public.report_content(text, uuid, text, text) to authenticated;
