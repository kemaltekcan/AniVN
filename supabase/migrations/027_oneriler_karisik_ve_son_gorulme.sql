-- AniVN - Adım 27: Öneriler her yenilemede değişir; ideal kişi yoksa son görülmesi en yakın olanlar önerilir
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-025 çalıştırılmış olmalı. 026'yı çalıştırdıysan sorun yok, çalıştırmadıysan çalıştırmana gerek yok: bu dosya 026'nın yerini alır.
-- UYGULAMA KODUNU GÜNCELLEMEDEN ÖNCE ÇALIŞTIR.
--
-- Neler değişir:
--   * suggested_people(): sayfada 15 kişi.
--       - Sıralama: önce ortak eseri olanlar (çok olan üstte); ideal kimse yoksa/yetmezse çevrim içi olanlar ve uygulamayı en son kullananlar
--         (public.presence.last_seen_at, uygulama açıkken dakikada bir güncellenir).
--       - İlk 2x15 aday içinden her çağrıda rastgele 15 kişi seçilir; yani sayfa yenilenince liste değişir.
--       - Yine SADECE yetişkin kullanıcıya sonuç verir ve SADECE yetişkin hesapları önerir. Kendin, engelleme ilişkisi olanlar ve takip ettiklerin çıkmaz.
--       - Son görülme bilgisi sadece sıralamada kullanılır; istemciye dönmez, başkalarına gösterilmez.
--   * suggested_works(): sayfada 15 eser. İlk 2x15 aday içinden her çağrıda rastgele 15 eser seçilir.
--   * "Önerilerde görünme" ayarı kaldırıldı: profiles.show_in_suggestions sütunu silinir (026'yı çalıştırdıysan oluşmuştu).
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

-- ============================================================
-- 1) Belirli bir kullanıcı yetişkin mi? (sadece diğer fonksiyonlar kullanır; istemci çağıramaz)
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
-- 2) Kişi önerisi
-- ============================================================
create or replace function public.suggested_people(p_limit integer default 15)
returns table (
  person_id uuid,
  person_nick text,
  person_display_name text,
  person_avatar_path text,
  person_gender text,
  shared_count integer,
  shared_works jsonb
)
language sql volatile security definer set search_path = '' as $$
  with candidates as (
    select
      p.id as person_id,
      p.nick as person_nick,
      p.display_name as person_display_name,
      p.avatar_path as person_avatar_path,
      p.gender as person_gender,
      s.shared_count,
      s.shared_works,
      pr.last_seen_at
    from public.profiles p
    left join public.presence pr on pr.user_id = p.id
    cross join lateral (
      select
        count(*)::integer as shared_count,
        coalesce(
          jsonb_agg(ranked_works.work order by ranked_works.rank_no) filter (where ranked_works.rank_no <= 3),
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
      ) ranked_works
    ) s
    where (select auth.uid()) is not null
      and public.is_adult_user()
      and p.id <> (select auth.uid())
      and public.is_adult_user_id(p.id)
      and not public.is_blocked_with(p.id)
      and not exists (
        select 1 from public.follows f
        where f.follower_id = (select auth.uid()) and f.followed_id = p.id
      )
  ),
  ranked as (
    select
      c.*,
      row_number() over (
        order by (c.shared_count > 0) desc, c.shared_count desc, c.last_seen_at desc nulls last, c.person_id
      ) as rank_no
    from candidates c
  ),
  picked as (
    select * from ranked
    where rank_no <= least(greatest(p_limit, 1), 50) * 2
    order by random()
    limit least(greatest(p_limit, 1), 50)
  )
  select
    picked.person_id,
    picked.person_nick,
    picked.person_display_name,
    picked.person_avatar_path,
    picked.person_gender,
    picked.shared_count,
    picked.shared_works
  from picked
  order by (picked.shared_count > 0) desc, random();
$$;

revoke all on function public.suggested_people(integer) from public, anon;
grant execute on function public.suggested_people(integer) to authenticated;

-- ============================================================
-- 3) Eser önerisi
-- ============================================================
create or replace function public.suggested_works(p_limit integer default 15)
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
language sql volatile security definer set search_path = '' as $$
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
  ),
  aggregated as (
    select
      w.id as work_id,
      w.title as work_title,
      w.type::text as work_type,
      w.release_year,
      w.anime_format,
      w.cover_url,
      w.average_rating,
      count(*)::integer as fan_count,
      count(similar_users.user_id)::integer as similar_fan_count,
      coalesce(sum(similar_users.score), 0)::integer as taste_score
    from liked
    join public.works w on w.id = liked.work_id
    left join similar_users on similar_users.user_id = liked.user_id
    where (select auth.uid()) is not null
      and (not w.is_adult_content or public.is_adult_user())
    group by w.id
  ),
  ranked as (
    select
      a.*,
      row_number() over (
        order by a.taste_score desc, a.fan_count desc, a.average_rating desc nulls last, a.work_title
      ) as rank_no
    from aggregated a
  ),
  picked as (
    select * from ranked
    where rank_no <= least(greatest(p_limit, 1), 30) * 2
    order by random()
    limit least(greatest(p_limit, 1), 30)
  )
  select
    picked.work_id,
    picked.work_title,
    picked.work_type,
    picked.release_year,
    picked.anime_format,
    picked.cover_url,
    picked.fan_count,
    picked.similar_fan_count,
    picked.taste_score
  from picked
  order by random();
$$;

revoke all on function public.suggested_works(integer) from public, anon;
grant execute on function public.suggested_works(integer) to authenticated;

-- ============================================================
-- 4) "Önerilerde görünme" ayarı kaldırıldı (026'da eklenmişse silinir; önce fonksiyonlar yenilendi)
-- ============================================================
alter table public.profiles drop column if exists show_in_suggestions;

-- Kontroller:
-- 1) Ayar sütunu gitti mi? (false)
-- select exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'show_in_suggestions');
-- 2) Yetkiler: anon_false = false, authenticated_true = true, helper_authenticated_false = false
-- select has_function_privilege('anon', 'public.suggested_people(integer)', 'execute') as anon_false,
--        has_function_privilege('authenticated', 'public.suggested_people(integer)', 'execute') as authenticated_true,
--        has_function_privilege('authenticated', 'public.is_adult_user_id(uuid)', 'execute') as helper_authenticated_false;
