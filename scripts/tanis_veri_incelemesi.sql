-- AniVN - Tanış için veri incelemesi (SADECE OKUR, hiçbir şey yazmaz/değiştirmez)
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas; çıkan tabloyu (metrik/değer) bana yapıştır.
-- "Uygun kayıt" = puanı 8 ve üstü olan VEYA "öne çıkar" işaretli liste kaydı (Tanış'ta eşleşmeye girecek eserler).
-- "Çift" = en az bir ortak uygun eseri olan iki kullanıcı.
-- Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

with eligible as (
  select user_id, work_id
  from public.library_entries
  where rating >= 8 or is_pinned
),
entries_per_user as (
  select user_id, count(*) as n from public.library_entries group by user_id
),
eligible_per_user as (
  select user_id, count(*) as n from eligible group by user_id
),
eligible_per_work as (
  select work_id, count(*) as n from eligible group by work_id
),
pairs as (
  select a.user_id as user_a, b.user_id as user_b, count(*) as shared
  from eligible a
  join eligible b on a.work_id = b.work_id and a.user_id < b.user_id
  group by a.user_id, b.user_id
),
matchable_users as (
  select user_a as user_id from pairs
  union
  select user_b from pairs
),
adult_flags as (
  select case
           when birth_date is not null
             then birth_date <= ((now() at time zone 'Europe/Istanbul')::date - interval '18 years')::date
           else extract(year from now())::int - birth_year >= 19
         end as is_adult
  from public.private_info
)
select metric, value from (
  select '01 toplam profil' as metric, count(*)::text as value from public.profiles
  union all select '02 listesinde en az 1 eser olan kullanıcı', count(*)::text from entries_per_user
  union all select '03 toplam liste kaydı', count(*)::text from public.library_entries
  union all select '04 kullanıcı başına liste kaydı: ortanca', coalesce(round((percentile_cont(0.5) within group (order by n))::numeric, 1)::text, '-') from entries_per_user
  union all select '05 kullanıcı başına liste kaydı: en çok', coalesce(max(n)::text, '-') from entries_per_user
  union all select '10 uygun kayıt (8+ ya da öne çıkan) toplam', count(*)::text from eligible
  union all select '11 en az 1 uygun kaydı olan kullanıcı', count(*)::text from eligible_per_user
  union all select '12 en az 3 uygun kaydı olan kullanıcı', count(*)::text from eligible_per_user where n >= 3
  union all select '13 en az 5 uygun kaydı olan kullanıcı', count(*)::text from eligible_per_user where n >= 5
  union all select '14 en az 30 uygun kaydı olan kullanıcı (toplu puanlayan)', count(*)::text from eligible_per_user where n >= 30
  union all select '15 kullanıcı başına uygun kayıt: ortanca', coalesce(round((percentile_cont(0.5) within group (order by n))::numeric, 1)::text, '-') from eligible_per_user
  union all select '16 kullanıcı başına uygun kayıt: en çok', coalesce(max(n)::text, '-') from eligible_per_user
  union all select '20 en az 1 uygun kullanıcısı olan eser', count(*)::text from eligible_per_work
  union all select '21 en az 2 uygun kullanıcısı olan eser (ortak olabilen)', count(*)::text from eligible_per_work where n >= 2
  union all select '22 bir eserin en çok uygun kullanıcısı', coalesce(max(n)::text, '-') from eligible_per_work
  union all select '30 çift: en az 1 ortak uygun eser', count(*)::text from pairs
  union all select '31 çift: en az 2 ortak uygun eser', count(*)::text from pairs where shared >= 2
  union all select '32 çift: en az 3 ortak uygun eser', count(*)::text from pairs where shared >= 3
  union all select '33 en az bir adayı olan kullanıcı', count(*)::text from matchable_users
  union all select '40 cinsiyet: erkek', count(*)::text from public.profiles where gender = 'male'
  union all select '41 cinsiyet: kadın', count(*)::text from public.profiles where gender = 'female'
  union all select '42 cinsiyet: boş (eski hesap)', count(*)::text from public.profiles where gender is null
  union all select '50 yetişkin (18+) sayılan hesap', count(*)::text from adult_flags where is_adult
  union all select '51 yetişkin sayılmayan hesap (13-17 ya da belirsiz)', count(*)::text from adult_flags where not is_adult
) as metrics
order by metric;
