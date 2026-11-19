-- AniVN - Adım 8b: profil fotoğrafı sınırını küçült
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-012 çalıştırılmış olmalı.
--
-- Profil fotoğrafı artık tarayıcıda en fazla 320x320'ye küçültülüyor (genelde 10-25 KB tutar);
-- depodaki dosya boyutu sınırı 200 KB'tan 100 KB'a iniyor. Uygulamadaki sınırla (domain/avatarImage.ts) aynı olmalı.
--
-- Bu dosya sunucuda çalıştırılmadan yazıldı; çalıştırınca hata alırsan mesajı olduğu gibi gönder.

update storage.buckets set file_size_limit = 102400 where id = 'avatars';
