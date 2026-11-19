-- AniVN - Adım 2a: eser kataloğu (works)
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
--
-- Veri kaynağı: VNDB veritabanı dökümü (ODbL lisansı, içerik hakları DbCL).
-- Atıf: "Contains data from VNDB (vndb.org), available under the Open Database License."
-- Bu tabloya sadece VNDB'den gelen veri girer; kullanıcı verisi (puan, liste, inceleme)
-- ayrı tablolarda tutulur. Böylece share-alike yükümlülüğü sadece bu tabloya bağlı kalır.

-- ============================================================
-- 1) Eser türü
-- ============================================================
create type public.work_type as enum ('anime', 'manga', 'visual_novel');

-- ============================================================
-- 2) Eserler
-- ============================================================
create table public.works (
  id uuid primary key default gen_random_uuid(),
  type public.work_type not null,
  -- VNDB kimliği (örn. 'v17'). Tekrar içe aktarmada eşleştirmek için benzersiz.
  vndb_id text unique check (vndb_id ~ '^v[0-9]+$'),
  title text not null,                -- romaji (gösterilen ad)
  original_title text,                -- orijinal ad (örn. Japonca)
  average_rating numeric(4, 2) check (average_rating between 1 and 10), -- oy yoksa boş
  vote_count integer not null default 0 check (vote_count >= 0),
  -- Sadece kimlik; görsel şimdilik gösterilmiyor. Güvenli (NSFW olmayan) değilse boş.
  cover_image_id text,
  -- Yetişkin içerikli eser: VN'nin TÜM sürümleri yetişkin içerikliyse işaretli (VNDB sürüm bilgisinden
  -- hesaplanır; 007 ile daraltıldı). 18 yaş altına gizlenir.
  is_adult_content boolean not null default false,
  created_at timestamptz not null default now()
);

-- Katalogda ad arama (ilike '%...%') için
create extension if not exists pg_trgm with schema extensions;
create index works_title_search on public.works using gin (title extensions.gin_trgm_ops);
create index works_original_title_search on public.works using gin (original_title extensions.gin_trgm_ops);
create index works_type_index on public.works (type);

-- ============================================================
-- 3) Kullanıcı yetişkin mi?
--    Sadece doğum yılı tutulduğu için kesin 18 yaşını geçmiş olanlar yetişkin sayılır
--    (yıl farkı >= 19). Bu yüzden 18 yaşına bu yıl girenler, gelecek yıla kadar
--    +18 eserleri göremez. Koruma amaçlı bilinçli bir seçim.
-- ============================================================
create function public.is_adult_user()
returns boolean language sql security definer set search_path = '' stable as $$
  select coalesce(
    (select extract(year from now())::int - birth_year >= 19
       from public.private_info
      where user_id = (select auth.uid())),
    false
  );
$$;

revoke all on function public.is_adult_user() from public, anon;
grant execute on function public.is_adult_user() to authenticated;

-- ============================================================
-- 4) Güvenlik: herkes okur (yetişkin içerik hariç), kimse istemciden yazamaz
--    Veriyi sen panelden / içe aktarma betiğiyle eklersin.
-- ============================================================
alter table public.works enable row level security;

create policy "giris yapanlar uygun eserleri gorebilir"
  on public.works for select to authenticated
  using (not is_adult_content or (select public.is_adult_user()));

grant select on public.works to authenticated;
