-- AniVN - Adım 1: profiller, güvenlik kuralları ve kayıt tetikleyicisi
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.

-- ============================================================
-- 1) Giriş yapan herkesin görebileceği profil bilgileri
-- ============================================================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nick text not null unique check (nick ~ '^[a-z0-9_]{3,20}$'),
  display_name text check (char_length(display_name) <= 20),
  bio text not null default '' check (char_length(bio) <= 150),
  avatar_path text,
  created_at timestamptz not null default now(),
  -- Ad ve biyografide link yasak (prototipteki kuralın sunucu tarafı)
  constraint profiles_no_links check (
    coalesce(display_name, '') !~* '(https?:|www\.|[a-z0-9-]\.(com|net|org|io|me|tr|co|ly|gg|xyz|app|dev|info|tv|ru|to|cc|gl|be)\y)'
    and bio !~* '(https?:|www\.|[a-z0-9-]\.(com|net|org|io|me|tr|co|ly|gg|xyz|app|dev|info|tv|ru|to|cc|gl|be)\y)'
  )
);

-- ============================================================
-- 2) Sadece sahibinin görebileceği özel bilgi (doğum yılı)
--    Yaş grubu ayrımı için gerekli, başkaları okuyamaz.
-- ============================================================
create table public.private_info (
  user_id uuid primary key references auth.users (id) on delete cascade,
  birth_year smallint not null check (birth_year between 1900 and 2100)
);

-- ============================================================
-- 3) Güvenlik: Row Level Security (satır düzeyinde güvenlik)
-- ============================================================
alter table public.profiles enable row level security;
alter table public.private_info enable row level security;

create policy "giris yapanlar profilleri gorebilir"
  on public.profiles for select to authenticated
  using (true);

create policy "kullanici sadece kendi profilini guncelleyebilir"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

create policy "kullanici sadece kendi ozel bilgisini gorebilir"
  on public.private_info for select to authenticated
  using (user_id = (select auth.uid()));

-- Yeni tablolar otomatik açılmadığı için hangi rolün ne yapabileceğini açıkça veriyoruz.
-- Profil oluşturma sadece aşağıdaki tetikleyiciyle olur (istemci doğrudan ekleyemez).
grant select on public.profiles to authenticated;
grant update (display_name, bio, avatar_path) on public.profiles to authenticated;
grant select on public.private_info to authenticated;

-- ============================================================
-- 4) Nick değiştirilemez (ikinci güvence)
-- ============================================================
create function public.protect_nick()
returns trigger language plpgsql as $$
begin
  if new.nick <> old.nick then
    raise exception 'Nick degistirilemez';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_nick
  before update on public.profiles
  for each row execute function public.protect_nick();

-- ============================================================
-- 5) Kayıt olunca profil otomatik oluşsun
--    Kayıt formundan gelen nick, ad ve doğum yılı kullanılır.
-- ============================================================
create function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, nick, display_name)
  values (
    new.id,
    lower(new.raw_user_meta_data ->> 'nick'),
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), '')
  );
  insert into public.private_info (user_id, birth_year)
  values (new.id, (new.raw_user_meta_data ->> 'birth_year')::smallint);
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================
-- 6) Kayıt formu için: nick boş mu? (giriş yapmadan çağrılabilir)
-- ============================================================
create function public.nick_available(p_nick text)
returns boolean language sql security definer set search_path = '' stable as $$
  select not exists (select 1 from public.profiles where nick = lower(p_nick));
$$;

grant execute on function public.nick_available(text) to anon, authenticated;
