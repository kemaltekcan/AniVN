-- AniVN - Adım 33: doğrulanmamış kayıtlar 24 saat sonra silinir; Supabase kullanıcı listesinde nick ve cinsiyet görünür
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-032 çalıştırılmış olmalı (031 şart). UYGULAMA KODUNU GÜNCELLEMEDEN ÖNCE ÇALIŞTIR.
--
-- Neler değişir:
--   1) Her gece e-postasını doğrulamamış ve hiç giriş yapmamış kayıtlar, oluşturulmasından 24 saat geçmişse silinir.
--      (031'den beri bunların uygulamada profili/nick'i yoktur; eski, 031 öncesi doğrulanmamış hesapların profili de zincirleme silinir.)
--      E-posta doğrulaması kapalıysa hiç kimse "doğrulanmamış" olmaz, yani bu iş bir şey silmez.
--   2) Kayıt formu artık Supabase kullanıcı kaydına "display_name" olarak "nick · cinsiyet" yazar (örn. kemal · Erkek);
--      Authentication > Users listesindeki "Display name" sütununda bu görünür. handle_new_user() artık bu değeri profilin görünen adı yapmaz
--      (görünen ad boş kalır, uygulama nick'i gösterir; kullanıcı profilinden değiştirebilir).
--   3) Mevcut hesaplar için aynı etiket tek seferde yazılır.
--   Not: Supabase'in Users tablosunun sütunları sabittir; sadece "Display name" sütununu biz doldurabiliyoruz.
--        Nick, ad ve cinsiyetin düzgün sütunlarla görüneceği yer: Table Editor > profiles tablosu.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

create extension if not exists pg_cron;

-- ============================================================
-- 1) Doğrulanmamış kayıtları 24 saat sonra sil
-- ============================================================
create or replace function public.delete_unconfirmed_users()
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from auth.users
  where email_confirmed_at is null
    and last_sign_in_at is null
    and created_at < now() - interval '24 hours';
end;
$$;
revoke all on function public.delete_unconfirmed_users() from public, anon, authenticated;

select cron.schedule('delete-unconfirmed-users', '40 3 * * *', $$select public.delete_unconfirmed_users()$$);

-- ============================================================
-- 2) Kayıt tetikleyicisi: metadata'daki display_name artık profilin adı olmaz (031'deki fonksiyonun aynısı, sadece o satır değişti)
-- ============================================================
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'Europe/Istanbul')::date;
  v_birth_date date;
  v_age integer;
  v_gender text := new.raw_user_meta_data ->> 'gender';
  v_nick text := lower(new.raw_user_meta_data ->> 'nick');
begin
  begin
    v_birth_date := (new.raw_user_meta_data ->> 'birth_date')::date;
  exception when others then
    v_birth_date := null;
  end;
  if v_birth_date is null or v_birth_date < date '1900-01-01' or v_birth_date > v_today then
    raise exception 'invalid_birth_date';
  end if;
  v_age := date_part('year', age(v_today, v_birth_date))::integer;
  if v_age < 13 or v_age > 100 then
    raise exception 'invalid_birth_date';
  end if;
  if v_gender is null or v_gender not in ('male', 'female') then
    raise exception 'invalid_gender';
  end if;
  if v_nick is null or v_nick !~ '^[a-z0-9_]{3,20}$' then
    raise exception 'invalid_nick';
  end if;

  if new.email_confirmed_at is null then
    return new;
  end if;

  insert into public.profiles (id, nick, display_name, gender)
  values (new.id, v_nick, null, v_gender)
  on conflict (id) do nothing;

  insert into public.private_info (user_id, birth_year, birth_date)
  values (new.id, extract(year from v_birth_date)::integer, v_birth_date)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- ============================================================
-- 3) Mevcut hesaplar için "nick · cinsiyet" etiketini bir kez yaz
-- ============================================================
update auth.users u
set raw_user_meta_data = coalesce(u.raw_user_meta_data, '{}'::jsonb) || jsonb_build_object(
  'display_name',
  p.nick || ' · ' || case p.gender when 'male' then 'Erkek' when 'female' then 'Kadın' else '-' end
)
from public.profiles p
where p.id = u.id;

-- Kontroller:
-- 1) İş kayıtlı mı? (delete-unconfirmed-users, active = true)
-- select jobname, schedule, active from cron.job where jobname = 'delete-unconfirmed-users';
-- 2) Etiketler yazıldı mı? (id, nick, display_name)
-- select p.nick, u.raw_user_meta_data ->> 'display_name' as display_name from public.profiles p join auth.users u on u.id = p.id limit 5;
-- 3) Şu an silinecek (24 saatten eski, doğrulanmamış) kayıt sayısı:
-- select count(*) from auth.users where email_confirmed_at is null and last_sign_in_at is null and created_at < now() - interval '24 hours';
