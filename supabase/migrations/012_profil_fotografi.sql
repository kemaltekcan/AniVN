-- AniVN - Adım 8: profil fotoğrafı yükleme (Supabase Storage)
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-011 çalıştırılmış olmalı.
--
-- Fotoğraflar veritabanına değil, Storage'daki `avatars` deposuna gider; veritabanında sadece
-- profiles.avatar_path içinde fotoğrafın bağlantısı durur. Uygulama fotoğrafı yüklemeden önce
-- tarayıcıda 512x512'ye küçültüp WebP'ye (olmazsa JPEG'e) çevirir; genelde 30-60 KB tutar.
--
-- Kurallar (uygulamaya güvenmeden, depo tarafında da zorlanır):
--   * Dosya en fazla 200 KB, sadece WebP ya da JPEG.
--   * Herkes sadece kendi klasörüne (avatars/<kullanici kimliği>/...) yazabilir ve silebilir.
--   * Fotoğrafı herkes bağlantıyla görebilir (depo herkese açık okunur).
--
-- Bilinen sınır: profiles.avatar_path hâlâ herhangi bir bağlantıyı kabul eder (arayüz sadece yüklemeye
-- izin verir). Başka depoya (örn. Cloudflare R2) geçmek kolay kalsın diye bilerek kısıtlanmadı.
--
-- Bu dosya sunucuda çalıştırılmadan yazıldı; çalıştırınca hata alırsan mesajı olduğu gibi gönder.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 204800, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "kendi klasorume profil fotografi yuklerim"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "kendi profil fotograflarimi gorurum"
  on storage.objects for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "kendi profil fotografimi silerim"
  on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
