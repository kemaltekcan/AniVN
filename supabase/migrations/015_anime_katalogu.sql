-- AniVN - Adım 10: anime kataloğu için `works` tablosunu genişlet
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-014 çalıştırılmış olmalı.
--
-- Veri kaynağı: anime-offline-database (github.com/manami-project/anime-offline-database),
-- Open Database License (ODbL) v1.0 + Database Contents License (DbCL) v1.0. Proje temmuz 2026'da arşivlendi,
-- yani veri 4 Temmuz 2026 itibarıyla dondurulmuş durumda.
-- Atıf: "Contains data from anime-offline-database (github.com/manami-project/anime-offline-database),
-- available under the Open Database License (ODbL) v1.0 and Database Contents License (DbCL) v1.0."
-- Bu tabloya sadece bu kaynaklardan gelen veri girer; kullanıcı verisi ayrı tablolarda tutulur.
--
-- Yeni sütunlar:
--   anime_source_id    : animenin kaynak sitedeki kimliği (örn. 'mal:1535'); tekrar içe aktarmada eşleştirmek için benzersiz
--   alternative_titles : diğer adlar (İngilizce, Japonca, Türkçe vb.), " | " ile ayrılmış; aramada kullanılır
--   release_year, episodes, anime_format : arama sonuçlarında aynı adlı kayıtları ayırt etmek için (TV, MOVIE, OVA...)
--   sort_weight        : arama sonuçlarının sıralaması (büyük olan üstte). VN'de oy sayısı, animede kaynak sayısı ve puan.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

alter table public.works
  add column if not exists anime_source_id text,
  add column if not exists alternative_titles text,
  add column if not exists release_year integer,
  add column if not exists episodes integer,
  add column if not exists anime_format text,
  add column if not exists sort_weight integer not null default 0;

-- Anime kimliği: 'kaynak:kimlik' biçiminde ve benzersiz.
alter table public.works drop constraint if exists works_anime_source_id_check;
alter table public.works add constraint works_anime_source_id_check check (anime_source_id ~ '^[a-z]+:.+$');
create unique index if not exists works_anime_source_id_unique on public.works (anime_source_id);

alter table public.works drop constraint if exists works_anime_format_check;
alter table public.works add constraint works_anime_format_check check (anime_format in ('TV', 'MOVIE', 'OVA', 'ONA', 'SPECIAL'));

-- Her eser türünün kendi kaynak kimliği olmalı: VN için VNDB kimliği, anime için anime kimliği.
alter table public.works drop constraint if exists works_source_matches_type;
alter table public.works add constraint works_source_matches_type check (
  (type = 'visual_novel' and vndb_id is not null)
  or (type = 'anime' and anime_source_id is not null)
  or type = 'manga'
);

-- VN'lerde sıralama oy sayısına göre kalır (daha önce aramanın kullandığı değer).
update public.works set sort_weight = vote_count where type = 'visual_novel' and sort_weight <> vote_count;

create index if not exists works_type_sort_index on public.works (type, sort_weight desc);
create index if not exists works_alternative_titles_search on public.works using gin (alternative_titles extensions.gin_trgm_ops);
