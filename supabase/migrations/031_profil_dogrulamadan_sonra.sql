-- AniVN - Adım 31: profil sadece e-posta doğrulandıktan sonra oluşur
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-030 çalıştırılmış olmalı. Uygulama kodunda değişiklik gerekmez.
--
-- Neler değişir:
--   * Kayıt anında bilgiler (nick, doğum tarihi, cinsiyet) doğrulanır ama PROFİL OLUŞTURULMAZ: nick ayrılmaz, uygulamada hesap görünmez,
--     giriş yapılamaz. E-postadaki bağlantıya basılınca profil ve özel bilgiler oluşur.
--   * E-posta doğrulaması kapalıysa (ya da hesap zaten doğrulanmış gelirse) profil kayıt anında oluşur, yani davranış aynı kalır.
--   * Dikkat: Supabase giriş sistemi (Auth) kayıt anında kendi tablosunda doğrulanmamış bir satır tutmak zorundadır; bu satır uygulama hesabı
--     değildir (profil yok, giriş yok, nick yok). Silinmesini istersen bana söyle.
--   * Küçük risk: iki kişi aynı nick ile kayıt olup ikisi de doğrularsa, geç doğrulayan kişi bağlantıya basınca hata görür (nick artık alınmış).
--     Kayıt formu nick'in boş olup olmadığını önceden kontrol ettiği için bu çok nadir bir durumdur.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'Europe/Istanbul')::date;
  v_birth_date date;
  v_age integer;
  v_gender text := new.raw_user_meta_data ->> 'gender';
  v_nick text := lower(new.raw_user_meta_data ->> 'nick');
begin
  -- Kayıt anında doğrulama (023'teki kuralların aynısı)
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

  -- E-posta henüz doğrulanmadıysa profil oluşturma; doğrulanınca tetikleyici tekrar çalışır.
  if new.email_confirmed_at is null then
    return new;
  end if;

  insert into public.profiles (id, nick, display_name, gender)
  values (
    new.id,
    v_nick,
    nullif(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), ''),
    v_gender
  )
  on conflict (id) do nothing;

  insert into public.private_info (user_id, birth_year, birth_date)
  values (new.id, extract(year from v_birth_date)::integer, v_birth_date)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

-- Kayıt anı tetikleyicisi zaten var (on_auth_user_created). E-posta doğrulanınca da aynı fonksiyonu çalıştır:
drop trigger if exists on_auth_user_confirmed on auth.users;
create trigger on_auth_user_confirmed
  after update of email_confirmed_at on auth.users
  for each row
  when (old.email_confirmed_at is null and new.email_confirmed_at is not null)
  execute function public.handle_new_user();

-- Kontrol (ikisi de true):
-- select exists (select 1 from pg_trigger where tgname = 'on_auth_user_confirmed' and tgrelid = 'auth.users'::regclass) as confirm_trigger,
--        pg_get_functiondef('public.handle_new_user'::regproc) like '%email_confirmed_at is null%' as defers_profile;
