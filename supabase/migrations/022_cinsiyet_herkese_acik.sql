-- AniVN - Adım 22: cinsiyet profilde herkese görünür; cinsiyeti boş eski hesaplar bir kez seçer
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-021 çalıştırılmış olmalı. UYGULAMA KODUNU GÜNCELLEMEDEN ÖNCE ÇALIŞTIR.
--
-- Neler değişir:
--   * Cinsiyet artık profiles.gender sütununda tutulur. profiles tablosunu giriş yapan herkes okuyabildiği için
--     cinsiyet de giriş yapan herkese görünür (profilde adın yanında ve ileride Tanış'ta). Yaş hâlâ gizli (private_info).
--   * 021'de private_info.gender'a yazılmış değerler profiles.gender'a kopyalanır, sonra o sütun silinir.
--   * Cinsiyet bir kez belirlenince değiştirilemez: istemciye güncelleme yetkisi yok + ikinci güvence olarak tetikleyici.
--   * Cinsiyeti boş (eski) hesaplar set_my_gender() ile TEK SEFER seçebilir; zaten doluysa 'already_set' hatası verir.
--   * Yeni kayıtlarda cinsiyet doğrudan profiles'a yazılır.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

alter table public.profiles add column if not exists gender text;

alter table public.profiles drop constraint if exists profiles_gender_check;
alter table public.profiles add constraint profiles_gender_check check (gender is null or gender in ('male', 'female'));

-- 021'de private_info'ya yazılan cinsiyetleri taşı, sonra eski sütunu kaldır (sütun yoksa bu blok bir şey yapmaz).
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'private_info' and column_name = 'gender'
  ) then
    update public.profiles p set gender = pi.gender
    from public.private_info pi
    where pi.user_id = p.id and p.gender is null and pi.gender in ('male', 'female');
    alter table public.private_info drop constraint if exists private_info_gender_check;
    alter table public.private_info drop column gender;
  end if;
end;
$$;

-- Dolu cinsiyet değiştirilemez (ikinci güvence; istemci zaten bu sütunu güncelleyemez)
create or replace function public.protect_gender()
returns trigger language plpgsql as $$
begin
  if old.gender is not null and new.gender is distinct from old.gender then
    raise exception 'Cinsiyet degistirilemez';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_protect_gender on public.profiles;
create trigger profiles_protect_gender
  before update on public.profiles
  for each row execute function public.protect_gender();

-- Cinsiyeti boş hesap, bir kez seçer. Hata metinleri: not_signed_in, invalid_gender, already_set
create or replace function public.set_my_gender(p_gender text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not_signed_in'; end if;
  if p_gender is null or p_gender not in ('male', 'female') then raise exception 'invalid_gender'; end if;
  update public.profiles set gender = p_gender where id = auth.uid() and gender is null;
  if not found then raise exception 'already_set'; end if;
end;
$$;

revoke all on function public.set_my_gender(text) from public, anon;
grant execute on function public.set_my_gender(text) to authenticated;

-- Kayıt tetikleyicisi: cinsiyet artık profiles'a yazılır, yaş private_info'ya (yıl - yaş - 1; bkz. 021)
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

  insert into public.profiles (id, nick, display_name, gender)
  values (
    new.id,
    lower(new.raw_user_meta_data ->> 'nick'),
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    v_gender
  );
  insert into public.private_info (user_id, birth_year)
  values (new.id, extract(year from now())::integer - v_age - 1);
  return new;
end;
$$;

-- Kontroller:
-- select gender, count(*) from public.profiles group by gender;   -- eski hesaplar 'null' görünür
-- select column_name from information_schema.columns where table_name = 'private_info';   -- 'gender' olmamalı
