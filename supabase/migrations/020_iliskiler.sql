-- AniVN - Adım 20: ilişkiler (teklif, kabul/red, liste), çevrim içi bilgisi, takipçiyi çıkarma
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-019 çalıştırılmış olmalı.
--
-- Kurallar (uygulamaya güvenmeden sunucuda zorlanır):
--   * Teklif sadece birbirini takip eden (karşılıklı takip) kişiler arasında gönderilebilir.
--   * İlişki türleri: 'friend' (Arkadaş), 'confidant' (Sırdaş). İki kişi arasında en fazla bir ilişki olur.
--   * Aynı kişiye aynı kişiden en fazla bir teklif gider. Reddedilen teklif kayıtta kalır (tekrar teklif engellenir);
--     teklifi gönderen kişi reddedilip reddedilmediğini göremez.
--   * Teklif yazma/kabul/red/kaldırma sadece aşağıdaki fonksiyonlarla yapılır (tablolara doğrudan yazma yetkisi yok).
--   * İki kişiden biri diğerini takibi bırakır, takipçiyi çıkarır ya da engellerse aralarındaki ilişki ve teklifler silinir.
--   * Çevrim içi bilgisi (son görülme) sadece kişinin kendisi ve ilişkisi olduğu kişiler tarafından okunabilir.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

-- ============================================================
-- 1) Takipçiyi çıkarma: takip edilen kişi, kendisini takip eden satırı silebilir
-- ============================================================
drop policy if exists "takipcimi cikarabilirim" on public.follows;
create policy "takipcimi cikarabilirim"
  on public.follows for delete to authenticated
  using (followed_id = (select auth.uid()));

-- ============================================================
-- 2) Kurulan ilişkiler. Çift her zaman (küçük id, büyük id) sırasıyla tutulur; böylece tek satır olur.
-- ============================================================
create table if not exists public.relationships (
  id uuid primary key default gen_random_uuid(),
  user_low uuid not null references public.profiles (id) on delete cascade,
  user_high uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('friend', 'confidant')),
  created_at timestamptz not null default now(),
  constraint relationships_ordered check (user_low < user_high),
  unique (user_low, user_high)
);

create index if not exists relationships_high_index on public.relationships (user_high);

alter table public.relationships enable row level security;

drop policy if exists "iliskileri herkes gorur" on public.relationships;
create policy "iliskileri herkes gorur"
  on public.relationships for select to authenticated
  using (true);

drop policy if exists "engelli kisinin iliskilerini gormem" on public.relationships;
create policy "engelli kisinin iliskilerini gormem"
  on public.relationships as restrictive for select to authenticated
  using (not public.is_blocked_with(user_low) and not public.is_blocked_with(user_high));

grant select on public.relationships to authenticated;

-- ============================================================
-- 3) İlişki teklifleri. Sadece gönderen ve alan kendi satırını görür.
--    seen_at: alan kişi "Teklifler" ekranını açınca dolar (kırmızı sayı bundan hesaplanır).
-- ============================================================
create table if not exists public.relationship_offers (
  id uuid primary key default gen_random_uuid(),
  proposer_id uuid not null references public.profiles (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('friend', 'confidant')),
  status text not null default 'pending' check (status in ('pending', 'declined')),
  seen_at timestamptz,
  created_at timestamptz not null default now(),
  constraint relationship_offers_not_self check (proposer_id <> recipient_id),
  unique (proposer_id, recipient_id)
);

create index if not exists relationship_offers_recipient_index on public.relationship_offers (recipient_id, status, seen_at);

alter table public.relationship_offers enable row level security;

drop policy if exists "tekliflerimi gorurum" on public.relationship_offers;
create policy "tekliflerimi gorurum"
  on public.relationship_offers for select to authenticated
  using (proposer_id = (select auth.uid()) or recipient_id = (select auth.uid()));

grant select on public.relationship_offers to authenticated;

-- ============================================================
-- 4) Çevrim içi bilgisi. Sadece kişinin kendisi ve ilişkisi olduğu kişiler okuyabilir.
-- ============================================================
create table if not exists public.presence (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  last_seen_at timestamptz not null default now()
);

alter table public.presence enable row level security;

drop policy if exists "kendi ve iliskilerimin son gorulmesini gorurum" on public.presence;
create policy "kendi ve iliskilerimin son gorulmesini gorurum"
  on public.presence for select to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.relationships r
      where (r.user_low = (select auth.uid()) and r.user_high = presence.user_id)
         or (r.user_high = (select auth.uid()) and r.user_low = presence.user_id)
    )
  );

grant select on public.presence to authenticated;

-- Uygulama açıkken düzenli aralıkla çağrılır; zamanı sunucu yazar (kullanıcı saatine güvenilmez).
create or replace function public.touch_presence()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not_signed_in';
  end if;
  insert into public.presence (user_id, last_seen_at) values (auth.uid(), now())
  on conflict (user_id) do update set last_seen_at = now();
end;
$$;

-- ============================================================
-- 5) Takip biterse (bırakma, çıkarma, engelleme) ilişki ve teklifler de biter
-- ============================================================
create or replace function public.end_relationship_when_follow_ends()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.relationships
  where user_low = case when old.follower_id < old.followed_id then old.follower_id else old.followed_id end
    and user_high = case when old.follower_id < old.followed_id then old.followed_id else old.follower_id end;
  delete from public.relationship_offers
  where (proposer_id = old.follower_id and recipient_id = old.followed_id)
     or (proposer_id = old.followed_id and recipient_id = old.follower_id);
  return old;
end;
$$;

drop trigger if exists follows_end_relationship on public.follows;
create trigger follows_end_relationship after delete on public.follows
  for each row execute function public.end_relationship_when_follow_ends();

-- ============================================================
-- 6) Fonksiyonlar. Hata durumunda şu metinlerden biriyle istisna fırlatır:
--    not_signed_in, invalid_target, invalid_kind, not_found, not_mutual,
--    already_related, already_offered, offer_from_them, offer_not_found, relationship_not_found
-- ============================================================
create or replace function public.send_relationship_offer(p_recipient_id uuid, p_kind text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_low uuid;
  v_high uuid;
begin
  if v_me is null then raise exception 'not_signed_in'; end if;
  if p_recipient_id is null or p_recipient_id = v_me then raise exception 'invalid_target'; end if;
  if p_kind is null or p_kind not in ('friend', 'confidant') then raise exception 'invalid_kind'; end if;
  if not exists (select 1 from public.profiles where id = p_recipient_id) then raise exception 'not_found'; end if;
  if public.is_blocked_with(p_recipient_id) then raise exception 'not_found'; end if;

  if not (
    exists (select 1 from public.follows where follower_id = v_me and followed_id = p_recipient_id)
    and exists (select 1 from public.follows where follower_id = p_recipient_id and followed_id = v_me)
  ) then
    raise exception 'not_mutual';
  end if;

  v_low := case when v_me < p_recipient_id then v_me else p_recipient_id end;
  v_high := case when v_me < p_recipient_id then p_recipient_id else v_me end;
  if exists (select 1 from public.relationships where user_low = v_low and user_high = v_high) then
    raise exception 'already_related';
  end if;
  if exists (select 1 from public.relationship_offers where proposer_id = v_me and recipient_id = p_recipient_id) then
    raise exception 'already_offered';
  end if;
  if exists (select 1 from public.relationship_offers where proposer_id = p_recipient_id and recipient_id = v_me and status = 'pending') then
    raise exception 'offer_from_them';
  end if;

  insert into public.relationship_offers (proposer_id, recipient_id, kind) values (v_me, p_recipient_id, p_kind);
end;
$$;

create or replace function public.respond_relationship_offer(p_offer_id uuid, p_accept boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_offer public.relationship_offers;
  v_low uuid;
  v_high uuid;
begin
  if v_me is null then raise exception 'not_signed_in'; end if;

  select * into v_offer from public.relationship_offers
  where id = p_offer_id and recipient_id = v_me and status = 'pending';
  if not found then raise exception 'offer_not_found'; end if;

  if p_accept then
    if not (
      exists (select 1 from public.follows where follower_id = v_me and followed_id = v_offer.proposer_id)
      and exists (select 1 from public.follows where follower_id = v_offer.proposer_id and followed_id = v_me)
    ) then
      raise exception 'not_mutual';
    end if;

    v_low := case when v_me < v_offer.proposer_id then v_me else v_offer.proposer_id end;
    v_high := case when v_me < v_offer.proposer_id then v_offer.proposer_id else v_me end;
    insert into public.relationships (user_low, user_high, kind) values (v_low, v_high, v_offer.kind)
    on conflict (user_low, user_high) do nothing;

    delete from public.relationship_offers
    where (proposer_id = v_me and recipient_id = v_offer.proposer_id)
       or (proposer_id = v_offer.proposer_id and recipient_id = v_me);
  else
    update public.relationship_offers set status = 'declined', seen_at = coalesce(seen_at, now()) where id = v_offer.id;
  end if;
end;
$$;

-- İlişkiyi iki taraftan biri kaldırabilir; aradaki teklif kayıtları da silinir (ileride yeniden teklif edilebilsin).
create or replace function public.remove_relationship(p_other_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_me uuid := auth.uid();
  v_low uuid;
  v_high uuid;
begin
  if v_me is null then raise exception 'not_signed_in'; end if;
  if p_other_id is null or p_other_id = v_me then raise exception 'invalid_target'; end if;

  v_low := case when v_me < p_other_id then v_me else p_other_id end;
  v_high := case when v_me < p_other_id then p_other_id else v_me end;
  delete from public.relationships where user_low = v_low and user_high = v_high;
  if not found then raise exception 'relationship_not_found'; end if;

  delete from public.relationship_offers
  where (proposer_id = v_me and recipient_id = p_other_id) or (proposer_id = p_other_id and recipient_id = v_me);
end;
$$;

-- "Teklifler" ekranı açılınca bekleyen tekliflerin hepsi görülmüş sayılır.
create or replace function public.mark_offers_seen()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  update public.relationship_offers set seen_at = now()
  where recipient_id = auth.uid() and status = 'pending' and seen_at is null;
end;
$$;

-- Başka bir kişiyle aramdaki durum: profildeki "Teklif et" düğmesi buna göre görünür.
--   offer_from_me: ben ona teklif gönderdim (bekliyor ya da reddedildi; reddedildiği bildirilmez)
--   offer_to_me: o bana bekleyen bir teklif gönderdi
create or replace function public.relationship_status(p_other_id uuid)
returns table (i_follow boolean, follows_me boolean, kind text, offer_from_me boolean, offer_to_me boolean)
language sql security definer set search_path = '' stable as $$
  select
    exists (select 1 from public.follows f where f.follower_id = (select auth.uid()) and f.followed_id = p_other_id),
    exists (select 1 from public.follows f where f.follower_id = p_other_id and f.followed_id = (select auth.uid())),
    (select r.kind from public.relationships r
      where r.user_low = case when (select auth.uid()) < p_other_id then (select auth.uid()) else p_other_id end
        and r.user_high = case when (select auth.uid()) < p_other_id then p_other_id else (select auth.uid()) end),
    exists (select 1 from public.relationship_offers o where o.proposer_id = (select auth.uid()) and o.recipient_id = p_other_id),
    exists (select 1 from public.relationship_offers o where o.proposer_id = p_other_id and o.recipient_id = (select auth.uid()) and o.status = 'pending');
$$;

-- Profildeki "Teklifler" düğmesinin kırmızı sayısı: bekleyen ve henüz görülmemiş teklifler.
create or replace function public.my_unseen_offer_count()
returns integer language sql security definer set search_path = '' stable as $$
  select count(*)::integer from public.relationship_offers
  where recipient_id = (select auth.uid()) and status = 'pending' and seen_at is null;
$$;

revoke all on function public.touch_presence() from public, anon;
revoke all on function public.my_unseen_offer_count() from public, anon;
revoke all on function public.send_relationship_offer(uuid, text) from public, anon;
revoke all on function public.respond_relationship_offer(uuid, boolean) from public, anon;
revoke all on function public.remove_relationship(uuid) from public, anon;
revoke all on function public.mark_offers_seen() from public, anon;
revoke all on function public.relationship_status(uuid) from public, anon;
grant execute on function public.touch_presence() to authenticated;
grant execute on function public.my_unseen_offer_count() to authenticated;
grant execute on function public.send_relationship_offer(uuid, text) to authenticated;
grant execute on function public.respond_relationship_offer(uuid, boolean) to authenticated;
grant execute on function public.remove_relationship(uuid) to authenticated;
grant execute on function public.mark_offers_seen() to authenticated;
grant execute on function public.relationship_status(uuid) to authenticated;

-- Kontrol (hepsi true dönmeli):
-- select to_regclass('public.relationships') is not null and to_regclass('public.relationship_offers') is not null and to_regclass('public.presence') is not null;
