-- AniVN - Adım 11: eser kapaklarının adresi
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-015 çalıştırılmış olmalı.
--
-- Kapaklar bizim depomuza kopyalanmaz; kaynak sitenin sunucusundaki görsele bağlantı olarak tutulur
-- (yer ve aktarım kotamızı yemez). Kapak görseli yüklenemezse arayüz renkli yer tutucuyu gösterir.
-- Yetişkin işaretli eserlerin kapak adresi kasıtlı olarak boş bırakılır (içe aktarma betiği yazmaz).
-- Görsellerin telif hakkı sahiplerine aittir; atıf Profil > Menü > "Veri kaynakları"nda gösterilir.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

alter table public.works add column if not exists cover_url text;

alter table public.works drop constraint if exists works_cover_url_check;
alter table public.works add constraint works_cover_url_check check (
  cover_url is null or (cover_url ~ '^https://' and char_length(cover_url) <= 500)
);
