-- AniVN - Adım 30: hesap silme (unutulma hakkı), eski veri temizlikleri, sahipsiz dosya tespiti
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-029 çalıştırılmış olmalı (pg_cron 029'da açıldı). UYGULAMA KODUNU GÜNCELLEMEDEN ÖNCE ÇALIŞTIR.
--
-- Neler değişir:
--   1) Hesabı kalıcı sil: kullanıcı onaylayınca silme isteği kaydedilir, tüm oturumları kapanır.
--      7 gün içinde tekrar giriş yaparsa istek iptal olur; yapmazsa her gece çalışan iş hesabı ve tüm içeriklerini siler.
--      (Profil fotoğrafı ve gönderi görselleri bir sonraki "sahipsiz dosya temizliği" çalışmasında depodan silinir.)
--   2) Cevaplanmamış mesaj istekleri 90 gün sonra silinir (her gece).
--   3) Şikayetlere "çözüldü" kutusu eklenir (reports tablosunda is_resolved). Çözüldü işaretlenen şikayet 1 yıl sonra silinir (her gece).
--      Nasıl işaretlenir: Supabase paneli > Table Editor > reports > ilgili satırda is_resolved kutusunu işaretle (çözüldüğü an kendiliğinden kaydedilir).
--   4) orphan_storage_objects(): hiçbir gönderiye/profile bağlı olmayan, 1 günden eski dosyaları bulur (silmeyi Edge Function yapar).
--      Şikayet kaydında geçen dosyalar (kanıt) silinmez.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

create extension if not exists pg_cron;

-- ============================================================
-- 1) Hesap silme isteği
--    Tabloyu uygulama doğrudan okuyamaz ya da yazamaz (kural ve yetki yok); sadece aşağıdaki fonksiyonlar kullanılır.
-- ============================================================
create table if not exists public.account_deletion_requests (
  user_id uuid primary key references auth.users (id) on delete cascade,
  requested_at timestamptz not null default now()
);
alter table public.account_deletion_requests enable row level security;

create or replace function public.request_account_deletion()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    raise exception 'not_signed_in';
  end if;
  insert into public.account_deletion_requests (user_id, requested_at)
  values (auth.uid(), now())
  on conflict (user_id) do update set requested_at = now();
end;
$$;

-- Giriş yapınca çağrılır: bekleyen silme isteği varsa iptal eder (true döner).
create or replace function public.cancel_account_deletion()
returns boolean language sql security definer set search_path = '' as $$
  with removed as (
    delete from public.account_deletion_requests where user_id = (select auth.uid()) returning 1
  )
  select exists (select 1 from removed);
$$;

revoke all on function public.request_account_deletion() from public, anon;
revoke all on function public.cancel_account_deletion() from public, anon;
grant execute on function public.request_account_deletion() to authenticated;
grant execute on function public.cancel_account_deletion() to authenticated;

-- 7 günü dolan hesapları siler. auth.users'tan silinince profil, liste, gönderi, mesaj... hepsi zincirleme silinir.
create or replace function public.process_account_deletions()
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.users
  where id in (
    select r.user_id from public.account_deletion_requests r
    where r.requested_at < now() - interval '7 days'
  );
end;
$$;
revoke all on function public.process_account_deletions() from public, anon, authenticated;

-- ============================================================
-- 2) Cevaplanmamış mesaj istekleri 90 gün sonra silinir
-- ============================================================
create or replace function public.delete_stale_message_requests()
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.conversations
  where status = 'pending' and created_at < now() - interval '90 days';
end;
$$;
revoke all on function public.delete_stale_message_requests() from public, anon, authenticated;

-- ============================================================
-- 3) Şikayetler: "çözüldü" işareti ve 1 yıl sonra silme
-- ============================================================
alter table public.reports add column if not exists is_resolved boolean not null default false;
alter table public.reports add column if not exists resolved_at timestamptz;

create or replace function public.set_report_resolved_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.is_resolved and not old.is_resolved then
    new.resolved_at := now();
  elsif not new.is_resolved then
    new.resolved_at := null;
  end if;
  return new;
end;
$$;
revoke all on function public.set_report_resolved_at() from public, anon, authenticated;

drop trigger if exists reports_set_resolved_at on public.reports;
create trigger reports_set_resolved_at before update of is_resolved on public.reports
  for each row execute function public.set_report_resolved_at();

create or replace function public.delete_old_resolved_reports()
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.reports
  where is_resolved and resolved_at < now() - interval '1 year';
end;
$$;
revoke all on function public.delete_old_resolved_reports() from public, anon, authenticated;

-- ============================================================
-- 4) Sahipsiz dosyalar: hiçbir gönderiye ya da profile bağlı olmayan, 1 günden eski dosyalar
--    (Yüklenip henüz bağlanmamış yeni dosyalar korunsun diye 1 gün beklenir.)
--    SADECE service_role (Edge Function) çağırabilir. Dosyaları silmek SQL ile değil, Storage API ile yapılmalı.
-- ============================================================
create or replace function public.orphan_storage_objects(p_bucket text, p_min_age interval default interval '1 day')
returns table (object_name text)
language sql stable security definer set search_path = '' as $$
  select o.name
  from storage.objects o
  where p_bucket in ('post-images', 'avatars')
    and o.bucket_id = p_bucket
    and o.created_at < now() - p_min_age
    and o.name not like '%.emptyFolderPlaceholder'
    and not exists (
      select 1 from public.posts p
      where p_bucket = 'post-images'
        and (substring(p.image_url from '/object/public/post-images/(.+)$') = o.name
          or substring(p.image_thumb_url from '/object/public/post-images/(.+)$') = o.name)
    )
    and not exists (
      select 1 from public.profiles pr
      where p_bucket = 'avatars'
        and substring(pr.avatar_path from '/object/public/avatars/(.+)$') = o.name
    )
    and not exists (
      select 1 from public.reports r where strpos(r.content_snapshot, o.name) > 0
    );
$$;
revoke all on function public.orphan_storage_objects(text, interval) from public, anon, authenticated;
grant execute on function public.orphan_storage_objects(text, interval) to service_role;

-- ============================================================
-- 5) Zamanlanmış işler (pg_cron saati GMT; Türkiye saatiyle +3)
-- ============================================================
select cron.schedule('process-account-deletions', '30 3 * * *', $$select public.process_account_deletions()$$);
select cron.schedule('delete-stale-message-requests', '10 3 * * *', $$select public.delete_stale_message_requests()$$);
select cron.schedule('delete-old-resolved-reports', '20 3 * * *', $$select public.delete_old_resolved_reports()$$);

-- Kontroller:
-- 1) Üç iş kayıtlı mı? (process-account-deletions, delete-stale-message-requests, delete-old-resolved-reports; active = true)
-- select jobname, schedule, active from cron.job order by jobname;
-- 2) Yetkiler: anon_false = false, auth_false = false, service_true = true
-- select has_function_privilege('anon', 'public.orphan_storage_objects(text, interval)', 'execute') as anon_false,
--        has_function_privilege('authenticated', 'public.request_account_deletion()', 'execute') as auth_true,
--        has_function_privilege('authenticated', 'public.orphan_storage_objects(text, interval)', 'execute') as auth_false,
--        has_function_privilege('service_role', 'public.orphan_storage_objects(text, interval)', 'execute') as service_true;
-- 3) Şu an sahipsiz görünen dosyalar (liste dönmeli; her satır gerçekten silinebilir bir dosya olmalı, emin değilsen silme):
-- select 'post-images' as bucket, object_name from public.orphan_storage_objects('post-images')
-- union all select 'avatars', object_name from public.orphan_storage_objects('avatars');
