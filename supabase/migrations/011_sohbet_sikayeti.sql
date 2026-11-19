-- AniVN - Adım 7b: sohbet şikayeti
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-010 çalıştırılmış olmalı.
--
-- Tek mesajı şikayet etmek yerine sohbetin tamamı şikayet edilir. Şikayet anında sohbetin SON 30 MESAJI
-- `content_snapshot` sütununa kopyalanır. Kullanıcı hesabını silerse sohbet ve mesajları da silinir
-- (ON DELETE CASCADE); bu kopya sayesinde ne yazıldığı yine de görülebilir.
--
-- Eski 'message' hedef türü veritabanında geçerli kalır (uygulama artık kullanmıyor), böylece daha önce
-- denenmiş şikayet satırları varsa bu dosya hata vermez.
--
-- Bu dosya sunucuda çalıştırılmadan yazıldı; çalıştırınca hata alırsan mesajı olduğu gibi gönder.

alter table public.reports drop constraint reports_target_kind_check;
alter table public.reports add constraint reports_target_kind_check
  check (target_kind in ('user', 'post', 'review', 'post_comment', 'review_comment', 'message', 'conversation'));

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
    select x.user_id, x.body into v_reported_user_id, v_snapshot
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
