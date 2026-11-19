-- AniVN - Adım 3: gönderiler + gönderi beğeni ve yorumları
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001, 002 ve 003 çalıştırılmış olmalı.
-- Gönderiler şimdilik sadece metindir (görsel kararı ertelendi).

-- ============================================================
-- 1) Gönderiler (en fazla 280 karakter, link yasak)
-- ============================================================
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 280),
  created_at timestamptz not null default now(),
  constraint posts_no_links check (
    body !~* '(https?:|www\.|[a-z0-9-]\.(com|net|org|io|me|tr|co|ly|gg|xyz|app|dev|info|tv|ru|to|cc|gl|be)\y)'
  )
);

create index posts_user_index on public.posts (user_id, created_at desc);

alter table public.posts enable row level security;

-- Şimdilik herkes yalnızca kendi gönderilerini görür.
-- Takip ve başkalarının profili geldiğinde bu kural bilinçli olarak genişletilecek.
create policy "kendi gonderilerimi gorurum"
  on public.posts for select to authenticated
  using (user_id = (select auth.uid()));

create policy "gonderi paylasirim"
  on public.posts for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "kendi gonderimi silerim"
  on public.posts for delete to authenticated
  using (user_id = (select auth.uid()));

grant select, delete on public.posts to authenticated;
grant insert (body) on public.posts to authenticated;

-- ============================================================
-- 2) Gönderi beğenileri
--    Kural: bir gönderiyi görebilen kişi beğenebilir ("görebilen" tanımı posts kuralından gelir).
-- ============================================================
create table public.post_likes (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

alter table public.post_likes enable row level security;

create policy "gorebildigim gonderinin begenilerini gorurum"
  on public.post_likes for select to authenticated
  using (exists (select 1 from public.posts where posts.id = post_id));

create policy "gorebildigim gonderiyi begenirim"
  on public.post_likes for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.posts where posts.id = post_id)
  );

create policy "kendi begenimi geri alirim (gonderi)"
  on public.post_likes for delete to authenticated
  using (user_id = (select auth.uid()));

grant select, delete on public.post_likes to authenticated;
grant insert (post_id) on public.post_likes to authenticated;

-- ============================================================
-- 3) Gönderi yorumları (en fazla 140 karakter, link yasak)
-- ============================================================
create table public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 140),
  created_at timestamptz not null default now(),
  constraint post_comments_no_links check (
    body !~* '(https?:|www\.|[a-z0-9-]\.(com|net|org|io|me|tr|co|ly|gg|xyz|app|dev|info|tv|ru|to|cc|gl|be)\y)'
  )
);

create index post_comments_post_index on public.post_comments (post_id, created_at);

alter table public.post_comments enable row level security;

create policy "gorebildigim gonderinin yorumlarini gorurum"
  on public.post_comments for select to authenticated
  using (exists (select 1 from public.posts where posts.id = post_id));

create policy "gorebildigim gonderiye yorum yazarim"
  on public.post_comments for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.posts where posts.id = post_id)
  );

-- Yorumu yazan ya da gönderinin sahibi silebilir.
create policy "kendi yorumumu ya da gonderimdeki yorumu silerim"
  on public.post_comments for delete to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.posts
      where posts.id = post_id and posts.user_id = (select auth.uid())
    )
  );

grant select, delete on public.post_comments to authenticated;
grant insert (post_id, body) on public.post_comments to authenticated;
