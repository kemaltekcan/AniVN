-- AniVN: anime kataloğunu `works` tablosuna aktar (works_anime_staging geçici tablosundan)
-- Supabase panelinde SQL Editor'da, aşağıdaki bölümleri AYRI AYRI çalıştır (her biri kendi sekmesinde ya da sırayla).
--
-- ÖNCE (bilgisayarında):
--   1) python scripts/anime_offline_to_csv.py "<dosya yolu>" works_anime.csv
--   2) Supabase > Table Editor > New table: adı `works_anime_staging`, "Import data via spreadsheet" ile
--      works_anime.csv dosyasını yükle. Önizlemede "34775 rows and 13 columns" yazmalı. Kaydet.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR (aynı anime kimliği ikinci kez eklenmez). Sunucuda çalıştırılmadan yazıldı;
-- hata alırsan mesajı olduğu gibi gönder.

-- ============================================================
-- 1) Önizleme: hiçbir şey değiştirmez. Beklenen: satir 34775, yetiskin 2546, kapakli 31877, benzersiz_kimlik 34775
-- ============================================================
select
  count(*) as satir,
  count(*) filter (where is_adult_content::text = 'true') as yetiskin,
  count(*) filter (where nullif(cover_url::text, '') is not null) as kapakli,
  count(distinct anime_source_id) as benzersiz_kimlik
from public.works_anime_staging;

-- ============================================================
-- 2) Ekle. Boş hücreler NULL olur; sayılar tür fark etmeksizin güvenle çevrilir.
-- ============================================================
insert into public.works (
  type, anime_source_id, title, original_title, alternative_titles, average_rating, vote_count,
  is_adult_content, release_year, episodes, anime_format, sort_weight, cover_url
)
select
  'anime'::public.work_type,
  s.anime_source_id::text,
  s.title::text,
  nullif(s.original_title::text, ''),
  nullif(s.alternative_titles::text, ''),
  nullif(s.average_rating::text, '')::numeric(4, 2),
  0,
  s.is_adult_content::text = 'true',
  nullif(s.release_year::text, '')::numeric::integer,
  nullif(s.episodes::text, '')::numeric::integer,
  s.anime_format::text,
  coalesce(nullif(s.sort_weight::text, '')::numeric::integer, 0),
  nullif(s.cover_url::text, '')
from public.works_anime_staging s
on conflict (anime_source_id) do nothing;

-- ============================================================
-- 3) Kontrol. Beklenen: anime 34775 / yetiskin 2546 / kapakli 31877; visual_novel 67838 / 28998 / 0
-- ============================================================
select type, count(*) as toplam,
       count(*) filter (where is_adult_content) as yetiskin,
       count(*) filter (where cover_url is not null) as kapakli
from public.works
group by type
order by type;

-- ============================================================
-- 4) Arama denemesi: İngilizce ad yazınca romaji adlı kayıt en üstte gelmeli (Shingeki no Kyojin)
-- ============================================================
select title, anime_format, release_year, sort_weight
from public.works
where type = 'anime' and (title ilike '%attack on titan%' or alternative_titles ilike '%attack on titan%')
order by sort_weight desc
limit 5;

-- ============================================================
-- 5) Tablo boyutu (ücretsiz plan sınırı 500 MB'dır; toplam veritabanı boyutuna da bak)
-- ============================================================
select pg_size_pretty(pg_total_relation_size('public.works')) as works_boyutu,
       pg_size_pretty(pg_database_size(current_database())) as toplam_veritabani;

-- ============================================================
-- 6) Geçici tabloyu sil (3. ve 4. bölüm doğru çıktıysa)
-- ============================================================
-- drop table public.works_anime_staging;
