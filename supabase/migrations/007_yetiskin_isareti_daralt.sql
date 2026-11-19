-- AniVN - Yama 4b: yetişkin içerik işaretini daralt
-- Eski kural: VN'nin HERHANGİ bir sürümü yetişkin içerikliyse işaretli (kataloğun ~%47'si).
-- Yeni kural: VN'nin TÜM sürümleri yetişkin içerikliyse işaretli.
-- RLS politikalarında değişiklik YOK; onlar zaten works.is_adult_content sütununa bakıyor.
--
-- ÖNCE (bilgisayarında):
--   1) VNDB dökümünün açılmış klasörünü hazırla (ilk yüklemede kullandığın klasör).
--   2) Yeni betikle CSV üret:
--        python scripts/vndb_to_csv.py <döküm klasörü> works_vndb_yeni.csv
--   3) Supabase > Table Editor > "New table" yerine "Import data from CSV" ile
--      works_vndb_yeni.csv dosyasını `works_staging` adlı YENİ bir tabloya yükle.
--      (Sadece vndb_id ve is_adult_content sütunları kullanılacak.)
--
-- SONRA bu dosyayı SQL Editor'da bölüm bölüm çalıştır.

-- ============================================================
-- 1) Önizleme: kaç eserin durumu değişecek? (hiçbir şey değiştirmez)
-- ============================================================
select
  count(*) filter (where w.is_adult_content and not (s.is_adult_content::text = 'true')) as acilacak_eser,
  count(*) filter (where not w.is_adult_content and s.is_adult_content::text = 'true') as gizlenecek_eser,
  count(*) filter (where s.is_adult_content::text = 'true') as yeni_toplam_yetiskin,
  count(*) as eslesen_eser
from public.works w
join public.works_staging s on s.vndb_id = w.vndb_id;

-- ============================================================
-- 2) Güncelle (sadece is_adult_content değişir; id'ler ve liste kayıtları korunur)
-- ============================================================
update public.works w
set is_adult_content = (s.is_adult_content::text = 'true')
from public.works_staging s
where s.vndb_id = w.vndb_id
  and w.is_adult_content is distinct from (s.is_adult_content::text = 'true');

-- ============================================================
-- 3) Kontrol: toplam yetişkin sayısı 1. bölümdeki "yeni_toplam_yetiskin" ile aynı olmalı
-- ============================================================
select count(*) filter (where is_adult_content) as yetiskin, count(*) as toplam
from public.works;

-- ============================================================
-- 4) Geçici tabloyu sil
-- ============================================================
drop table public.works_staging;
