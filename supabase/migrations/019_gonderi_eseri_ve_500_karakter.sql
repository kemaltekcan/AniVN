-- AniVN - Adım 19: gönderiye (opsiyonel) eser eklenebilir + gönderi sınırı 500 karakter + Keşfet için hızlı sorgular
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-018 çalıştırılmış olmalı.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

-- ============================================================
-- 1) Gönderi sınırı 280 -> 500 karakter
--    (Sütun kontrolünün adı ne olursa olsun, "char_length(body)" içeren kontrolü bulup yenisini koyar.
--     "posts_no_links" kontrolüne dokunmaz.)
-- ============================================================
do $$
declare
  old_check record;
begin
  for old_check in
    select conname from pg_constraint
    where conrelid = 'public.posts'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) like '%char_length(body)%'
  loop
    execute format('alter table public.posts drop constraint %I', old_check.conname);
  end loop;
end;
$$;

alter table public.posts add constraint posts_body_length check (char_length(body) between 1 and 500);

-- ============================================================
-- 2) Gönderiye eser (opsiyonel). Eser silinirse gönderi kalır, eser bağlantısı boşalır.
--    Eser sonradan değiştirilemez (sadece paylaşırken seçilir); güncelleme yetkisi verilmez.
-- ============================================================
alter table public.posts add column if not exists work_id uuid references public.works (id) on delete set null;

grant insert (work_id) on public.posts to authenticated;

-- Eser seçilmişse, kullanıcının o eseri görebiliyor olması gerekir (yetişkin eserler 18 yaş altına kapalı).
drop policy if exists "gonderi paylasirim" on public.posts;
create policy "gonderi paylasirim"
  on public.posts for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and (work_id is null or exists (select 1 from public.works where works.id = work_id))
  );

-- ============================================================
-- 3) Keşfet sorguları için indeksler (en yeni 100 paylaşım ve esere göre süzme)
-- ============================================================
create index if not exists posts_created_index on public.posts (created_at desc);
create index if not exists posts_work_index on public.posts (work_id, created_at desc) where work_id is not null;
create index if not exists library_entries_reviewed_index on public.library_entries (reviewed_at desc) where review <> '';
create index if not exists library_entries_work_review_index on public.library_entries (work_id, reviewed_at desc) where review <> '';

-- Kontrol (sonuç: kısıt 'between 1 and 500', sütun var):
-- select pg_get_constraintdef(oid) from pg_constraint where conrelid = 'public.posts'::regclass and conname = 'posts_body_length';
-- select column_name from information_schema.columns where table_schema = 'public' and table_name = 'posts' and column_name = 'work_id';
