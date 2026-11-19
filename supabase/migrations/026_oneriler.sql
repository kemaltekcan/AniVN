-- AniVN - Adım 26: Öneriler (eser önerisi + kişi önerisi)
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-025 çalıştırılmış olmalı. UYGULAMA KODUNU GÜNCELLEMEDEN ÖNCE ÇALIŞTIR.
--
-- Neler değişir:
--   * profiles.show_in_suggestions: kullanıcı "önerilerde başkalarına görün" seçeneğini açıp kapatır (varsayılan: açık).
--   * suggested_people(): giriş yapan kullanıcıya önerilecek kişiler.
--       - SADECE yetişkin (18+) kullanıcıya sonuç verir ve SADECE yetişkin hesapları önerir. 18 altı ya da yaşı belirsiz hesaplar çıkmaz.
--       - Kendin, engelleme ilişkisi olanlar, zaten takip ettiklerin ve "önerilerde görünme"yi kapatanlar çıkmaz.
--       - Ortak eser: ikinizin de listesinde olan eserler. Ortak eseri çok olan üstte; ortak eseri olmayanlar altta (yeni katılanlar önce).
--       - Kişi başına en fazla 3 ortak eser adı döner (iki tarafın puan toplamı yüksek olandan başlar).
--   * suggested_works(): giriş yapan kullanıcıya önerilen eserler (listende olmayanlar).
--       - Başkalarının 8+ verdiği ya da öne çıkardığı eserler aday olur.
--       - Zevki sana yakın kullanıcılar (ortak eserlerde puanı en fazla 2 farklı olanlar) daha çok ağırlık taşır.
--       - Zevk eşleşmesi yoksa en çok sevilen eserler gösterilir (veri azken sayfa boş kalmasın).
--       - Yetişkin içerikli eserler sadece yetişkin kullanıcıya önerilir.
--   * Bu iki fonksiyon SADECE giriş yapmış kullanıcı çalıştırabilir; kimsenin e-postası, doğum tarihi ya da başka özel bilgisi dönmez.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

-- ============================================================
-- 1) "Önerilerde görün" ayarı
-- ============================================================
alter table public.profiles add column if not exists show_in_suggestions boolean not null default true;
grant update (show_in_suggestions) on public.profiles to authenticated;

-- ============================================================
-- 2) Belirli bir kullanıcı yetişkin mi? (sadece diğer fonksiyonlar kullanır; istemci çağıramaz)
--    Kural is_adult_user() ile aynı: doğum tarihi varsa 18 yaşını doldurmuş olmalı; yoksa doğum yılı farkı >= 19.
-- ============================================================
create or replace function public.is_adult_user_id(p_user_id uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select coalesce(
    (select case
              when birth_date is not null
                then birth_date <= ((now() at time zone 'Europe/Istanbul')::date - interval '18 years')::date
              else extract(year from now())::int - birth_year >= 19
            end
       from public.private_info
      where user_id = p_user_id),
    false
  );
$$;

revoke all on function public.is_adult_user_id(uuid) from public, anon, authenticated;

-- ============================================================
-- 3) Kişi önerisi
-- ============================================================
create or replace function public.suggested_people(p_limit integer default 20)
returns table (
  person_id uuid,
  person_nick text,
  person_display_name text,
  person_avatar_path text,
  person_gender text,
  shared_count integer,
  shared_works jsonb
)
language sql security definer set search_path = '' stable as $$
  select
    p.id,
    p.nick,
    p.display_name,
    p.avatar_path,
    p.gender,
    s.shared_count,
    s.shared_works
  from public.profiles p
  cross join lateral (
    select
      count(*)::integer as shared_count,
      coalesce(
        jsonb_agg(ranked.work order by ranked.rank_no) filter (where ranked.rank_no <= 3),
        '[]'::jsonb
      ) as shared_works
    from (
      select
        row_number() over (order by (mine.rating + theirs.rating) desc, w.title) as rank_no,
        jsonb_build_object(
          'id', w.id,
          'title', w.title,
          'type', w.type,
          'release_year', w.release_year,
          'anime_format', w.anime_format,
          'cover_url', w.cover_url
        ) as work
      from public.library_entries mine
      join public.library_entries theirs on theirs.work_id = mine.work_id and theirs.user_id = p.id
      join public.works w on w.id = mine.work_id
      where mine.user_id = (select auth.uid())
    ) ranked
  ) s
  where (select auth.uid()) is not null
    and public.is_adult_user()
    and p.id <> (select auth.uid())
    and p.show_in_suggestions
    and public.is_adult_user_id(p.id)
    and not public.is_blocked_with(p.id)
    and not exists (
      select 1 from public.follows f
      where f.follower_id = (select auth.uid()) and f.followed_id = p.id
    )
  order by s.shared_count desc, p.created_at desc
  limit least(greatest(p_limit, 1), 50);
$$;

revoke all on function public.suggested_people(integer) from public, anon;
grant execute on function public.suggested_people(integer) to authenticated;

-- ============================================================
-- 4) Eser önerisi
-- ============================================================
create or replace function public.suggested_works(p_limit integer default 12)
returns table (
  work_id uuid,
  work_title text,
  work_type text,
  release_year integer,
  anime_format text,
  cover_url text,
  fan_count integer,
  similar_fan_count integer,
  taste_score integer
)
language sql security definer set search_path = '' stable as $$
  with similar_users as (
    select theirs.user_id, count(*)::integer as score
    from public.library_entries mine
    join public.library_entries theirs on theirs.work_id = mine.work_id and theirs.user_id <> mine.user_id
    where mine.user_id = (select auth.uid())
      and abs(mine.rating - theirs.rating) <= 2
    group by theirs.user_id
  ),
  liked as (
    select e.work_id, e.user_id
    from public.library_entries e
    where (e.rating >= 8 or e.is_pinned)
      and e.user_id <> (select auth.uid())
      and not public.is_blocked_with(e.user_id)
      and not exists (
        select 1 from public.library_entries mine
        where mine.user_id = (select auth.uid()) and mine.work_id = e.work_id
      )
  )
  select
    w.id,
    w.title,
    w.type::text,
    w.release_year,
    w.anime_format,
    w.cover_url,
    count(*)::integer,
    count(similar_users.user_id)::integer,
    coalesce(sum(similar_users.score), 0)::integer
  from liked
  join public.works w on w.id = liked.work_id
  left join similar_users on similar_users.user_id = liked.user_id
  where (select auth.uid()) is not null
    and (not w.is_adult_content or public.is_adult_user())
  group by w.id
  order by coalesce(sum(similar_users.score), 0) desc, count(*) desc, w.average_rating desc nulls last, w.title
  limit least(greatest(p_limit, 1), 30);
$$;

revoke all on function public.suggested_works(integer) from public, anon;
grant execute on function public.suggested_works(integer) to authenticated;

-- Kontroller (sırayla çalıştır):
-- 1) Yeni sütun var mı? (true)
-- select exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'show_in_suggestions');
-- 2) Yetki: anon_false = false, authenticated_true = true, helper_authenticated_false = false
-- select has_function_privilege('anon', 'public.suggested_people(integer)', 'execute') as anon_false,
--        has_function_privilege('authenticated', 'public.suggested_people(integer)', 'execute') as authenticated_true,
--        has_function_privilege('authenticated', 'public.is_adult_user_id(uuid)', 'execute') as helper_authenticated_false;
