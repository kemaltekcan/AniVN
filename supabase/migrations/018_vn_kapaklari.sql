-- AniVN - Adım 18: görsel roman (VN) kapaklarının adresi
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 016 çalıştırılmış olmalı (works.cover_url sütunu).
--
-- VNDB kapak adresi: https://t.vndb.org/cv/<son iki hane>/<sayı>.jpg  (standart boy, yaklaşık 256x360; kartta 40x52 px gösterilir)
-- Örnek: cover_image_id 'cv79412' -> https://t.vndb.org/cv/12/79412.jpg
-- Not: küçük boy (cv.t) her görsel için yok, 404 verebiliyor; bu yüzden kullanılmıyor.
-- Kimlikler içe aktarma sırasında zaten süzülmüştür (oy sayısı >= 2, cinsellik ve şiddet ortalaması düşük).
-- Yetişkin işaretli VN'lerin kapağı kasıtlı olarak yazılmaz.
-- Görseller bizim depomuza kopyalanmaz; yüklenemezse arayüz renkli yer tutucuyu gösterir.
--
-- TEKRAR ÇALIŞTIRILABİLİR: önce VN kapak adreslerini sıfırlar, sonra kimliklerden yeniden üretir.
-- Anime kapaklarına (cover_url dolu, type = 'anime') dokunmaz.

update public.works
set cover_url = null
where type = 'visual_novel' and cover_url is not null;

update public.works
set cover_url = 'https://t.vndb.org/cv/'
  || lpad(right(substr(cover_image_id, 3), 2), 2, '0')
  || '/' || substr(cover_image_id, 3) || '.jpg'
where type = 'visual_novel'
  and not is_adult_content
  and cover_image_id ~ '^cv[0-9]+$';

-- Kontrol: toplam 36653 satır olmalı; örnek adresler
-- select count(*) from public.works where type = 'visual_novel' and cover_url is not null;
-- select vndb_id, title, cover_url from public.works where vndb_id in ('v17', 'v11', 'v2002');
