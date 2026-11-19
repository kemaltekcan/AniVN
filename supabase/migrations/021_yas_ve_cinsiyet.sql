-- AniVN - Adım 21: kayıtta yaş (en az 18) ve cinsiyet
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-020 çalıştırılmış olmalı. UYGULAMA KODUNU GÜNCELLEMEDEN ÖNCE ÇALIŞTIR (yeni kayıt formu "age" ve "gender" gönderir).
--
-- Neler değişir:
--   * Kayıt formu doğum yılı yerine yaş gönderir. Yaş en az 18, en fazla 100 olmalı (sunucuda zorlanır).
--   * Yaştan doğum yılı hesaplanır ve mevcut private_info.birth_year sütununa yazılır: yıl - yaş - 1.
--     (Yaş 18 ise doğum yılı iki olası yıldan erken olanı seçilir; böylece is_adult_user() (yıl farkı >= 19) kesin yetişkinleri doğru sayar.)
--     Sonuç: bu kuraldan sonra kayıt olan herkes yetişkin sayılır; +18 işaretli eserler onlara görünür.
--   * Cinsiyet: 'male' | 'female'. Sadece private_info'da tutulur (sadece sahibi okur) ve kayıttan sonra değiştirilemez:
--     private_info üzerinde istemciye güncelleme yetkisi hiç verilmemiştir.
--   * Eski hesaplarda cinsiyet boştur (null).
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

alter table public.private_info add column if not exists gender text;

alter table public.private_info drop constraint if exists private_info_gender_check;
alter table public.private_info add constraint private_info_gender_check check (gender is null or gender in ('male', 'female'));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_age integer := (new.raw_user_meta_data ->> 'age')::integer;
  v_gender text := new.raw_user_meta_data ->> 'gender';
begin
  if v_age is null or v_age < 18 or v_age > 100 then
    raise exception 'invalid_age';
  end if;
  if v_gender is null or v_gender not in ('male', 'female') then
    raise exception 'invalid_gender';
  end if;

  insert into public.profiles (id, nick, display_name)
  values (
    new.id,
    lower(new.raw_user_meta_data ->> 'nick'),
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), '')
  );
  insert into public.private_info (user_id, birth_year, gender)
  values (new.id, extract(year from now())::integer - v_age - 1, v_gender);
  return new;
end;
$$;

-- Kontrol 1: yeni kural kurulu mu? (true dönmeli)
-- select pg_get_functiondef('public.handle_new_user'::regproc) like '%invalid_gender%';
-- Kontrol 2: 18 yaşından küçük (yıl farkı < 18) eski hesap var mı? (0 olmalı; varsa hesapları sen değerlendir)
-- select count(*) from public.private_info where extract(year from now())::integer - birth_year < 18;
