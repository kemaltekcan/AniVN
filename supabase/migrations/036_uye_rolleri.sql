-- AniVN - Adım 36: üye rolleri ('üye' / 'mod'). "moderators" tablosunun yerini alır.
-- NOT: Orijinal dosya kayboldu; bu dosya 24.12.2026'da canlı veritabanındaki tanımlardan yeniden çıkarıldı
-- (mevcut üyeleri ve eski moderatörleri aktaran bölüm yeniden yazıldı).
-- Önce 001-035 çalıştırılmış olmalı. Tekrar çalıştırılabilir.
-- Moderatör yapmak: Table Editor > member_roles > ilgili satırda role = mod

create table if not exists public.member_roles (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  nick text not null,
  role text not null default 'üye' check (role in ('üye', 'mod'))
);
-- Politika ve yetki yok: uygulama doğrudan okuyamaz/yazamaz.
alter table public.member_roles enable row level security;
revoke select, insert, update, delete on public.member_roles from anon, authenticated;

-- Mevcut üyeler
insert into public.member_roles (user_id, nick)
select p.id, p.nick from public.profiles p
on conflict (user_id) do nothing;

-- Eski moderatörleri aktar, sonra eski tabloyu kaldır
do $$
begin
  if to_regclass('public.moderators') is not null then
    update public.member_roles set role = 'mod'
    where user_id in (select user_id from public.moderators);
    drop table public.moderators;
  end if;
end;
$$;

-- Yeni profil açılınca rol satırı oluşur
create or replace function public.create_member_role()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.member_roles (user_id, nick) values (new.id, new.nick)
  on conflict (user_id) do nothing;
  return new;
end;
$$;
revoke all on function public.create_member_role() from public, anon, authenticated;

drop trigger if exists profiles_create_member_role on public.profiles;
create trigger profiles_create_member_role after insert on public.profiles
  for each row execute function public.create_member_role();

create or replace function public.is_moderator()
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (
    select 1 from public.member_roles r
    where r.user_id = (select auth.uid()) and r.role = 'mod'
  );
$$;
revoke all on function public.is_moderator() from public, anon;
grant execute on function public.is_moderator() to authenticated;

create or replace function public.is_moderator_id(p_user_id uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select exists (select 1 from public.member_roles r where r.user_id = p_user_id and r.role = 'mod');
$$;
revoke all on function public.is_moderator_id(uuid) from public, anon, authenticated;
