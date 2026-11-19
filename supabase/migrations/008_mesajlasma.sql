-- AniVN - Adım 5: mesajlaşma (mesaj isteği, sohbet, okunmamış sayacı)
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-007 çalıştırılmış olmalı.
--
-- Kurallar:
--   * İlk mesaj bir "mesaj isteği"dir. Karşı taraf kabul edene kadar iki taraf da yeni mesaj yazamaz.
--   * Sohbeti silmek sadece silenin tarafında olur; karşı taraf mesajları görmeye devam eder.
--   * Mesaj en fazla 500 karakter, link yasak.
--   * Kimin kime istek gönderebileceği TEK yerde: can_send_message_request().
--     Yaş grubu ya da engelleme kuralı gelince sadece o fonksiyon değişir.
--
-- Bu dosya sunucuda çalıştırılmadan yazıldı; çalıştırınca hata alırsan mesajı olduğu gibi gönder.

-- ============================================================
-- 1) Sohbetler (iki kişi arasında en fazla bir sohbet)
-- ============================================================
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles (id) on delete cascade, -- ilk mesajı gönderen
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  constraint conversations_not_self check (requester_id <> recipient_id)
);

-- A->B ve B->A aynı çift sayılır.
create unique index conversations_pair_unique
  on public.conversations (least(requester_id, recipient_id), greatest(requester_id, recipient_id));
create index conversations_requester_index on public.conversations (requester_id);
create index conversations_recipient_index on public.conversations (recipient_id);

-- ============================================================
-- 2) Sohbetin her tarafının kendi durumu: en son ne zaman okudu, ne zaman sildi
-- ============================================================
create table public.conversation_participants (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  last_read_at timestamptz not null default '1970-01-01 00:00:00+00',
  cleared_at timestamptz not null default '1970-01-01 00:00:00+00',
  primary key (conversation_id, user_id)
);

create index conversation_participants_user_index on public.conversation_participants (user_id);

-- ============================================================
-- 3) Mesajlar (en fazla 500 karakter, link yasak)
-- ============================================================
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now(),
  constraint messages_no_links check (
    body !~* '(https?:|www\.|[a-z0-9-]\.(com|net|org|io|me|tr|co|ly|gg|xyz|app|dev|info|tv|ru|to|cc|gl|be)\y)'
  )
);

create index messages_conversation_index on public.messages (conversation_id, created_at desc);

-- ============================================================
-- 4) Güvenlik: Row Level Security
-- ============================================================
alter table public.conversations enable row level security;
alter table public.conversation_participants enable row level security;
alter table public.messages enable row level security;

-- Sohbeti sadece iki tarafı görür.
create policy "kendi sohbetlerimi gorurum"
  on public.conversations for select to authenticated
  using ((select auth.uid()) in (requester_id, recipient_id));

-- Sadece isteği alan taraf, bekleyen isteği kabul edebilir. Başka hiçbir alan değişmez.
create policy "gelen mesaj istegini kabul ederim"
  on public.conversations for update to authenticated
  using (recipient_id = (select auth.uid()) and status = 'pending')
  with check (recipient_id = (select auth.uid()) and status = 'accepted');

create policy "kendi sohbet durumumu gorurum"
  on public.conversation_participants for select to authenticated
  using (user_id = (select auth.uid()));

-- Mesajları sadece sohbetin tarafları görür; kendi sildiğim zamandan önceki mesajlar görünmez.
create policy "sohbetimdeki mesajlari gorurum"
  on public.messages for select to authenticated
  using (
    exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and (select auth.uid()) in (c.requester_id, c.recipient_id)
    )
    and messages.created_at > coalesce(
      (select p.cleared_at from public.conversation_participants p
        where p.conversation_id = messages.conversation_id and p.user_id = (select auth.uid())),
      '1970-01-01 00:00:00+00'
    )
  );

-- Sadece kabul edilmiş sohbette, sohbetin tarafı olarak mesaj yazılır.
create policy "kabul edilmis sohbete mesaj yazarim"
  on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and exists (
      select 1 from public.conversations c
      where c.id = messages.conversation_id
        and c.status = 'accepted'
        and (select auth.uid()) in (c.requester_id, c.recipient_id)
    )
  );

grant select on public.conversations to authenticated;
grant update (status) on public.conversations to authenticated;
grant select on public.conversation_participants to authenticated;
grant select on public.messages to authenticated;
grant insert (conversation_id, body) on public.messages to authenticated;

-- ============================================================
-- 5) Kim kime mesaj isteği gönderebilir? (TEK YER)
--    Şimdilik: kendine gönderemezsin ve alıcı var olmalı. Yaş grubu ya da engelleme kuralı
--    eklenecekse sadece bu fonksiyon değiştirilir.
-- ============================================================
create function public.can_send_message_request(p_sender_id uuid, p_recipient_id uuid)
returns boolean language sql security definer set search_path = '' stable as $$
  select p_sender_id <> p_recipient_id
    and exists (select 1 from public.profiles where id = p_recipient_id);
$$;

revoke all on function public.can_send_message_request(uuid, uuid) from public, anon, authenticated;

-- ============================================================
-- 6) İlk mesajı (mesaj isteğini) gönder: sohbeti, iki tarafın durumunu ve mesajı birlikte oluşturur.
--    Hata durumunda şu metinlerden biriyle istisna fırlatır: not_signed_in, not_allowed, conversation_exists
-- ============================================================
create function public.start_message_request(p_recipient_id uuid, p_body text)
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

-- ============================================================
-- 7) Sohbeti okundu işaretle / sadece kendi tarafımda sil
-- ============================================================
create function public.mark_conversation_read(p_conversation_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.conversation_participants
  set last_read_at = now()
  where conversation_id = p_conversation_id and user_id = (select auth.uid());
$$;

create function public.clear_conversation(p_conversation_id uuid)
returns void language sql security definer set search_path = '' as $$
  update public.conversation_participants
  set cleared_at = now(), last_read_at = now()
  where conversation_id = p_conversation_id and user_id = (select auth.uid());
$$;

revoke all on function public.mark_conversation_read(uuid) from public, anon;
revoke all on function public.clear_conversation(uuid) from public, anon;
grant execute on function public.mark_conversation_read(uuid) to authenticated;
grant execute on function public.clear_conversation(uuid) to authenticated;

-- ============================================================
-- 8) Mesaj kutusu: benim sohbetlerim, en son mesaja göre sıralı
--    Sadece görebildiğim mesajı olan sohbetler gelir (sildiğim sohbet yeni mesaj gelene kadar listede görünmez).
--    Bu fonksiyon çağıranın yetkisiyle çalışır; kimin ne göreceğini yukarıdaki güvenlik kuralları belirler.
-- ============================================================
create function public.my_conversations()
returns table (
  conversation_id uuid,
  status text,
  requester_id uuid,
  other_user_id uuid,
  other_nick text,
  other_display_name text,
  other_avatar_path text,
  last_message_body text,
  last_message_at timestamptz,
  last_message_sender_id uuid,
  unread_count integer
)
language sql stable set search_path = '' as $$
  select
    c.id,
    c.status,
    c.requester_id,
    counterpart.id,
    counterpart.nick,
    counterpart.display_name,
    counterpart.avatar_path,
    last_message.body,
    last_message.created_at,
    last_message.sender_id,
    (
      select count(*)::integer
      from public.messages m
      where m.conversation_id = c.id
        and m.sender_id <> (select auth.uid())
        and m.created_at > me.last_read_at
    )
  from public.conversations c
  join public.conversation_participants me
    on me.conversation_id = c.id and me.user_id = (select auth.uid())
  join public.profiles counterpart
    on counterpart.id = case when c.requester_id = (select auth.uid()) then c.recipient_id else c.requester_id end
  cross join lateral (
    select m.body, m.created_at, m.sender_id
    from public.messages m
    where m.conversation_id = c.id
    order by m.created_at desc
    limit 1
  ) last_message
  order by last_message.created_at desc;
$$;

create function public.my_unread_message_count()
returns integer language sql stable set search_path = '' as $$
  select coalesce(sum(unread_count), 0)::integer from public.my_conversations();
$$;

revoke all on function public.my_conversations() from public, anon;
revoke all on function public.my_unread_message_count() from public, anon;
grant execute on function public.my_conversations() to authenticated;
grant execute on function public.my_unread_message_count() to authenticated;
