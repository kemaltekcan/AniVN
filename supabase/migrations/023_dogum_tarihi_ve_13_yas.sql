-- AniVN - Adım 23: kayıtta tam doğum tarihi, minimum yaş 13, yetişkin sınırı 18
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-022 çalıştırılmış olmalı. UYGULAMA KODUNU GÜNCELLEMEDEN ÖNCE ÇALIŞTIR (yeni kayıt formu "birth_date" gönderir).
--
-- Neler değişir:
--   * private_info'ya birth_date (tam doğum tarihi) sütunu eklenir. Sadece sahibi okur; istemciye yazma yetkisi yoktur (değişmedi).
--   * Kayıt tetikleyicisi handle_new_user(): artık "age" değil "birth_date" (YYYY-MM-DD) bekler.
--       - Yaş 13'ten küçük ya da 100'den büyükse, tarih geçersiz ya da gelecekteyse kayıt reddedilir (invalid_birth_date).
--       - birth_year sütunu da doğum tarihinden doldurulur (eski kodlarla uyum için).
--       - "display_name" artık kayıtta gönderilmez; boş kalır ve uygulama nick'i gösterir (profilden sonra düzenlenebilir).
--   * is_adult_user(): yetişkin sınırı 18.
--       - birth_date olan hesaplar: bugün (İstanbul saati) doğum gününden en az 18 yıl sonraysa yetişkin.
--       - Sadece yılı olan eski hesaplar: eski kural aynen sürer (yıl farkı >= 19 = kesin 18 yaşını geçmiş). Bunlar tam tarih girmedikçe değişmez.
--   * Yetişkin işaretli eserler yine sadece is_adult_user() = true olanlara görünür; doğum günü geçince erişim kendiliğinden açılır.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

alter table public.private_info add column if not exists birth_date date;

alter table public.private_info drop constraint if exists private_info_birth_date_check;
alter table public.private_info add constraint private_info_birth_date_check
  check (birth_date is null or birth_date >= date '1900-01-01');

-- Yetişkin mi? (18 yaş)
create or replace function public.is_adult_user()
returns boolean language sql security definer set search_path = '' stable as $$
  select coalesce(
    (select case
              when birth_date is not null
                then birth_date <= ((now() at time zone 'Europe/Istanbul')::date - interval '18 years')::date
              else extract(year from now())::int - birth_year >= 19
            end
       from public.private_info
      where user_id = (select auth.uid())),
    false
  );
$$;

revoke all on function public.is_adult_user() from public, anon;
grant execute on function public.is_adult_user() to authenticated;

-- Kayıt tetikleyicisi: nick, doğum tarihi ve cinsiyet gelir; ad boş kalır
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'Europe/Istanbul')::date;
  v_birth_date date;
  v_age integer;
  v_gender text := new.raw_user_meta_data ->> 'gender';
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

  insert into public.profiles (id, nick, display_name, gender)
  values (
    new.id,
    lower(new.raw_user_meta_data ->> 'nick'),
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), ''),
    v_gender
  );
  insert into public.private_info (user_id, birth_year, birth_date)
  values (new.id, extract(year from v_birth_date)::integer, v_birth_date);
  return new;
end;
$$;

-- Kontrol 1: yeni kayıt kuralı kurulu mu? (true dönmeli)
-- select pg_get_functiondef('public.handle_new_user'::regproc) like '%invalid_birth_date%';
-- Kontrol 2: yetişkin kuralı yeni mi? (true dönmeli)
-- select pg_get_functiondef('public.is_adult_user'::regproc) like '%birth_date%';
-- Kontrol 3: birth_date sütunu var mı? (true dönmeli)
-- select exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'private_info' and column_name = 'birth_date');
