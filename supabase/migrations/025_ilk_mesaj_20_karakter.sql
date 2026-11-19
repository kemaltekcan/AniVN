-- AniVN - Adım 25: ilk mesaj (mesaj isteği) en fazla 20 karakter
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-024 çalıştırılmış olmalı. UYGULAMA KODUNU GÜNCELLEMEDEN ÖNCE ÇALIŞTIR.
--
-- Neler değişir:
--   * start_message_request(): ilk mesaj (baştaki/sondaki boşluklar atıldıktan sonra) en fazla 20 karakter olabilir.
--     Aşılırsa 'first_message_too_long' hatası verir. Karşı taraf isteği kabul ettikten sonra mesajlar yine 500 karakterdir.
--   * Başka hiçbir şey değişmez: sohbet, kabul, engelleme ve bildirim kuralları aynı kalır.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

create or replace function public.start_message_request(p_recipient_id uuid, p_body text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_sender_id uuid := auth.uid();
  v_conversation_id uuid;
begin
  if v_sender_id is null then
    raise exception 'not_signed_in';
  end if;
  if not public.can_send_message_request(v_sender_id, p_recipient_id) then
    raise exception 'not_allowed';
  end if;
  if char_length(btrim(p_body)) > 20 then
    raise exception 'first_message_too_long';
  end if;
  if exists (
    select 1 from public.conversations c
    where least(c.requester_id, c.recipient_id) = least(v_sender_id, p_recipient_id)
      and greatest(c.requester_id, c.recipient_id) = greatest(v_sender_id, p_recipient_id)
  ) then
    raise exception 'conversation_exists';
  end if;

  insert into public.conversations (requester_id, recipient_id)
  values (v_sender_id, p_recipient_id)
  returning id into v_conversation_id;

  -- Gönderen kendi mesajını okunmuş sayar; alıcı için ilk mesaj okunmamış kalır.
  insert into public.conversation_participants (conversation_id, user_id, last_read_at)
  values (v_conversation_id, v_sender_id, now());
  insert into public.conversation_participants (conversation_id, user_id)
  values (v_conversation_id, p_recipient_id);

  insert into public.messages (conversation_id, sender_id, body)
  values (v_conversation_id, v_sender_id, btrim(p_body));

  return v_conversation_id;
end;
$$;

revoke all on function public.start_message_request(uuid, text) from public, anon;
grant execute on function public.start_message_request(uuid, text) to authenticated;

-- Kontrol (true dönmeli):
-- select pg_get_functiondef('public.start_message_request'::regproc) like '%first_message_too_long%';
