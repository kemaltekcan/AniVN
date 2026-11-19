-- AniVN - Adım 9: gönderi görseli (Supabase Storage)
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-013 çalıştırılmış olmalı.
--
-- Her gönderiye en fazla 1 görsel eklenebilir. Görsel iki dosyadır: akışta gösterilen küçük önizleme
-- (400 piksel, en fazla 25 KB) ve dokununca açılan büyük dosya (1024 piksel, en fazla 100 KB). İkisi de
-- tarayıcıda küçültülüp WebP'ye (olmazsa JPEG'e) çevrilir; veritabanında sadece bağlantıları durur.
--
-- Kurallar (uygulamaya güvenmeden, sunucuda da zorlanır):
--   * Kullanıcı başına en fazla 5 görselli gönderi. Doluyken yeni görselli gönderi reddedilir ('image_limit_reached').
--   * Bir gönderinin görseli sonradan değiştirilemez ya da eklenemez; sadece KALDIRILABİLİR (gönderi ve yazısı kalır).
--   * Depo: sadece WebP/JPEG, dosya başına en fazla 100 KB, herkes sadece kendi klasörüne yazar/siler.
--   * Şikayet edilen gönderinin kaydına görselin bağlantısı da yazılır.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR: var olan parçaları atlar ya da yeniler, eksik olanları tamamlar.
-- Bu dosya sunucuda çalıştırılmadan yazıldı; çalıştırınca hata alırsan mesajı olduğu gibi gönder.

-- ============================================================
-- 1) Gönderiye görsel sütunları (ikisi birlikte dolu ya da birlikte boş)
-- ============================================================
alter table public.posts
  add column if not exists image_url text,
  add column if not exists image_thumb_url text;

alter table public.posts
  drop constraint if exists posts_image_pair,
  drop constraint if exists posts_image_url_length;

alter table public.posts
  add constraint posts_image_pair check ((image_url is null) = (image_thumb_url is null)),
  add constraint posts_image_url_length check (char_length(image_url) <= 500 and char_length(image_thumb_url) <= 500);

-- Görsel limiti kontrolü için hızlı sayım.
create index if not exists posts_with_image_index on public.posts (user_id) where image_url is not null;

-- Yazma yetkileri: görselli gönderi paylaşılabilir; var olan gönderide görsel sadece kaldırılabilir.
grant insert (image_url, image_thumb_url) on public.posts to authenticated;
grant update (image_url, image_thumb_url) on public.posts to authenticated;

drop policy if exists "kendi gonderimin gorselini kaldiririm" on public.posts;
create policy "kendi gonderimin gorselini kaldiririm"
  on public.posts for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and image_url is null and image_thumb_url is null);

-- ============================================================
-- 2) Kullanıcı başına en fazla 5 görselli gönderi
--    Aynı kullanıcının aynı anda yaptığı iki paylaşım sınırı aşmasın diye kullanıcı başına kilit alınır.
-- ============================================================
create or replace function public.enforce_post_image_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.image_url is not null then
    perform pg_advisory_xact_lock(hashtext(new.user_id::text));
    if (
      select count(*) from public.posts p
      where p.user_id = new.user_id and p.image_url is not null and p.id <> new.id
    ) >= 5 then
      raise exception 'image_limit_reached';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_post_image_limit() from public, anon, authenticated;

drop trigger if exists posts_image_limit on public.posts;
create trigger posts_image_limit before insert on public.posts
  for each row execute function public.enforce_post_image_limit();

-- ============================================================
-- 3) Gönderi görselleri deposu (herkese açık okunur; sadece WebP/JPEG, en fazla 100 KB)
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('post-images', 'post-images', true, 102400, array['image/webp', 'image/jpeg'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "kendi klasorume gonderi gorseli yuklerim" on storage.objects;
create policy "kendi klasorume gonderi gorseli yuklerim"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'post-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "kendi gonderi gorsellerimi gorurum" on storage.objects;
create policy "kendi gonderi gorsellerimi gorurum"
  on storage.objects for select to authenticated
  using (bucket_id = 'post-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "kendi gonderi gorselimi silerim" on storage.objects;
create policy "kendi gonderi gorselimi silerim"
  on storage.objects for delete to authenticated
  using (bucket_id = 'post-images' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ============================================================
-- 4) Şikayet kaydına görselin bağlantısını ekle (011'deki fonksiyonun güncel hâli)
-- ============================================================
create or replace function public.report_content(p_target_kind text, p_target_id uuid, p_reason text, p_details text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_reporter_id uuid := auth.uid();
  v_reported_user_id uuid;
  v_context_id uuid;
  v_snapshot text;
begin
  if v_reporter_id is null then
    raise exception 'not_signed_in';
  end if;

  if p_target_kind = 'user' then
    select p.id, p.nick into v_reported_user_id, v_snapshot
    from public.profiles p where p.id = p_target_id;
  elsif p_target_kind = 'post' then
    -- Görselli gönderide görselin bağlantısı da kopyalanır (görsel silinirse dosya da silinir, bağlantı kalır).
    select x.user_id, x.body || case when x.image_url is not null then E'\nGörsel: ' || x.image_url else '' end
      into v_reported_user_id, v_snapshot
    from public.posts x where x.id = p_target_id;
  elsif p_target_kind = 'review' then
    select e.user_id, e.review into v_reported_user_id, v_snapshot
    from public.library_entries e where e.id = p_target_id;
  elsif p_target_kind = 'post_comment' then
    select c.user_id, c.body, c.post_id into v_reported_user_id, v_snapshot, v_context_id
    from public.post_comments c where c.id = p_target_id;
  elsif p_target_kind = 'review_comment' then
    select c.user_id, c.body, c.library_entry_id into v_reported_user_id, v_snapshot, v_context_id
    from public.review_comments c where c.id = p_target_id;
  elsif p_target_kind = 'message' then
    -- Sadece sohbetin tarafı olarak gördüğüm mesajı şikayet edebilirim.
    select m.sender_id, m.body, m.conversation_id into v_reported_user_id, v_snapshot, v_context_id
    from public.messages m
    join public.conversations c on c.id = m.conversation_id
    where m.id = p_target_id and v_reporter_id in (c.requester_id, c.recipient_id);
  elsif p_target_kind = 'conversation' then
    -- Şikayet edilen kişi sohbetin karşı tarafıdır. Sadece sohbetin tarafı şikayet edebilir.
    select case when c.requester_id = v_reporter_id then c.recipient_id else c.requester_id end, c.id
      into v_reported_user_id, v_context_id
    from public.conversations c
    where c.id = p_target_id and v_reporter_id in (c.requester_id, c.recipient_id);

    if v_reported_user_id is not null then
      -- Son 30 mesaj, eskiden yeniye: "2026-11-13 20:04 nick: metin". Silinmiş (gizlenmiş) mesajlar da dahil.
      select string_agg(last_messages.line, E'\n' order by last_messages.created_at) into v_snapshot
      from (
        select m.created_at,
               to_char(m.created_at at time zone 'UTC', 'YYYY-MM-DD HH24:MI') || ' ' || p.nick || ': ' || m.body as line
        from public.messages m
        join public.profiles p on p.id = m.sender_id
        where m.conversation_id = p_target_id
        order by m.created_at desc
        limit 30
      ) last_messages;
    end if;
  else
    raise exception 'invalid_target';
  end if;

  if v_reported_user_id is null then
    raise exception 'target_not_found';
  end if;
  if v_reported_user_id = v_reporter_id then
    raise exception 'own_content';
  end if;

  insert into public.reports (reporter_id, reported_user_id, target_kind, target_id, context_id, reason, details, content_snapshot)
  values (v_reporter_id, v_reported_user_id, p_target_kind, p_target_id, v_context_id, p_reason, btrim(p_details), coalesce(v_snapshot, ''))
  on conflict (reporter_id, target_kind, target_id) do nothing;

  if not found then
    raise exception 'already_reported';
  end if;
end;
$$;
