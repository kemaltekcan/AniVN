-- AniVN - Adım 2b: kullanıcı listesi (puan, inceleme) + inceleme beğeni ve yorumları
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001 ve 002 çalıştırılmış olmalı.

-- ============================================================
-- 1) Listedeki eserler (kullanıcı başına eser başına bir kayıt)
-- ============================================================
create table public.library_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  -- Eser silinmeye çalışılırsa, listede olan eser için silme reddedilir (veri kaybını önler).
  work_id uuid not null references public.works (id) on delete restrict,
  rating smallint not null check (rating between 1 and 10),
  is_pinned boolean not null default false,
  review text not null default '' check (char_length(review) <= 1500),
  -- İnceleme ilk yazıldığında sunucu doldurur, istemci değiştiremez.
  reviewed_at timestamptz,
  started_on date,
  finished_on date,
  created_at timestamptz not null default now(),
  unique (user_id, work_id),
  constraint library_entries_dates_in_order check (
    started_on is null or finished_on is null or finished_on >= started_on
  ),
  -- İncelemede link yasak (istemcideki kuralın sunucu tarafı)
  constraint library_entries_review_no_links check (
    review !~* '(https?:|www\.|[a-z0-9-]\.(com|net|org|io|me|tr|co|ly|gg|xyz|app|dev|info|tv|ru|to|cc|gl|be)\y)'
  )
);

create index library_entries_user_index on public.library_entries (user_id);
create index library_entries_work_index on public.library_entries (work_id);

-- İnceleme boşken tarih de boş; boşken yazılınca o an kaydedilir.
create function public.set_review_time()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.review = '' then
    new.reviewed_at := null;
  elsif tg_op = 'INSERT' or old.review = '' then
    new.reviewed_at := now();
  else
    new.reviewed_at := old.reviewed_at;
  end if;
  return new;
end;
$$;

create trigger library_entries_set_review_time
  before insert or update on public.library_entries
  for each row execute function public.set_review_time();

alter table public.library_entries enable row level security;

-- Şimdilik herkes yalnızca kendi kayıtlarını görür.
-- Başkalarının profili/Keşfet geldiğinde bu kural bilinçli olarak genişletilecek.
create policy "kendi listemi gorurum"
  on public.library_entries for select to authenticated
  using (user_id = (select auth.uid()));

-- Eser, kullanıcıya görünüyorsa eklenebilir (18 yaş altı, +18 eseri ekleyemez).
create policy "kendi listeme eser eklerim"
  on public.library_entries for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.works where works.id = work_id)
  );

create policy "kendi listemi guncellerim"
  on public.library_entries for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "kendi listemden eser silerim"
  on public.library_entries for delete to authenticated
  using (user_id = (select auth.uid()));

grant select, delete on public.library_entries to authenticated;
grant insert (work_id, rating, is_pinned, review, started_on, finished_on)
  on public.library_entries to authenticated;
grant update (rating, is_pinned, review, started_on, finished_on)
  on public.library_entries to authenticated;

-- ============================================================
-- 2) İnceleme beğenileri
--    Kural: bir incelemeyi görebilen kişi beğenebilir. "Görebilen" tanımı
--    library_entries kuralından gelir; o genişleyince bu da kendiliğinden genişler.
-- ============================================================
create table public.review_likes (
  library_entry_id uuid not null references public.library_entries (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (library_entry_id, user_id)
);

alter table public.review_likes enable row level security;

create policy "gorebildigim incelemenin begenilerini gorurum"
  on public.review_likes for select to authenticated
  using (exists (select 1 from public.library_entries entry where entry.id = library_entry_id));

create policy "gorebildigim incelemeyi begenirim"
  on public.review_likes for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.library_entries entry
      where entry.id = library_entry_id and entry.review <> ''
    )
  );

create policy "kendi begenimi geri alirim"
  on public.review_likes for delete to authenticated
  using (user_id = (select auth.uid()));

grant select, delete on public.review_likes to authenticated;
grant insert (library_entry_id) on public.review_likes to authenticated;

-- ============================================================
-- 3) İnceleme yorumları (en fazla 140 karakter, link yasak)
-- ============================================================
create table public.review_comments (
  id uuid primary key default gen_random_uuid(),
  library_entry_id uuid not null references public.library_entries (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 140),
  created_at timestamptz not null default now(),
  constraint review_comments_no_links check (
    body !~* '(https?:|www\.|[a-z0-9-]\.(com|net|org|io|me|tr|co|ly|gg|xyz|app|dev|info|tv|ru|to|cc|gl|be)\y)'
  )
);

create index review_comments_entry_index on public.review_comments (library_entry_id, created_at);

alter table public.review_comments enable row level security;

create policy "gorebildigim incelemenin yorumlarini gorurum"
  on public.review_comments for select to authenticated
  using (exists (select 1 from public.library_entries entry where entry.id = library_entry_id));

create policy "gorebildigim incelemeye yorum yazarim"
  on public.review_comments for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.library_entries entry
      where entry.id = library_entry_id and entry.review <> ''
    )
  );

-- Yorumu yazan ya da incelemenin sahibi silebilir.
create policy "kendi yorumumu ya da incelememdeki yorumu silerim"
  on public.review_comments for delete to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1 from public.library_entries entry
      where entry.id = library_entry_id and entry.user_id = (select auth.uid())
    )
  );

grant select, delete on public.review_comments to authenticated;
grant insert (library_entry_id, body) on public.review_comments to authenticated;
