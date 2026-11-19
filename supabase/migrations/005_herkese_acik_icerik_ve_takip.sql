-- AniVN - Adım 4a: gönderi, liste ve incelemeler herkese açık + takip tablosu
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-004 çalıştırılmış olmalı.
--
-- Karar: gönderiler, listeler ve incelemeler giriş yapan herkese açık.
-- Gizli profil seçeneği ileride eklenecek (bu kuralların tek yerden daraltılması yeterli olacak).
-- Beğeni ve yorum tabloları "içeriği görebilen yorum yapabilir" kuralına bağlı olduğu için
-- onlar bu dosyada değişmeden kendiliğinden herkese açılır.

-- ============================================================
-- 1) Gönderiler: giriş yapan herkes tüm gönderileri görür
-- ============================================================
drop policy "kendi gonderilerimi gorurum" on public.posts;

create policy "gonderileri herkes gorur"
  on public.posts for select to authenticated
  using (true);

-- ============================================================
-- 2) Liste kayıtları ve incelemeler: kullanıcıya görünen eserlerin kayıtları herkese açık
--    (18 yaş altına +18 eserler görünmez; eserin görünürlüğü works kuralından gelir.)
-- ============================================================
drop policy "kendi listemi gorurum" on public.library_entries;

create policy "listeleri herkes gorur"
  on public.library_entries for select to authenticated
  using (exists (select 1 from public.works where works.id = work_id));

-- ============================================================
-- 3) Takip (anında takip; onay gerekmez çünkü profiller açık)
-- ============================================================
create table public.follows (
  follower_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  followed_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, followed_id),
  constraint follows_not_self check (follower_id <> followed_id)
);

create index follows_followed_index on public.follows (followed_id);

alter table public.follows enable row level security;

-- Takip eden ve takip edilen listeleri profilde herkese görünür.
create policy "takipleri herkes gorur"
  on public.follows for select to authenticated
  using (true);

create policy "kendi adima takip ederim"
  on public.follows for insert to authenticated
  with check (follower_id = (select auth.uid()));

create policy "kendi takibimi birakirim"
  on public.follows for delete to authenticated
  using (follower_id = (select auth.uid()));

grant select, delete on public.follows to authenticated;
grant insert (followed_id) on public.follows to authenticated;
