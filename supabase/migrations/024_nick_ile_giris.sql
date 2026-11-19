-- AniVN - Adım 24: nick ile giriş için e-posta bulma fonksiyonu
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-023 çalıştırılmış olmalı. Bu dosya tek başına bir şey değiştirmez; "login-with-nick" Edge Function'ı bunu çağırır.
--
-- Neler değişir:
--   * login_email_for_nick(nick): nick'e ait hesabın e-postasını döndürür (yoksa null).
--   * Bu fonksiyonu SADECE service_role çalıştırabilir (Edge Function sunucu tarafında). anon ve authenticated roller ÇALIŞTIRAMAZ;
--     yani tarayıcıdan kimse bir nick yazıp e-posta öğrenemez.
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

create or replace function public.login_email_for_nick(p_nick text)
returns text language sql security definer set search_path = '' stable as $$
  select u.email::text
    from public.profiles p
    join auth.users u on u.id = p.id
   where p.nick = lower(p_nick);
$$;

revoke all on function public.login_email_for_nick(text) from public, anon, authenticated;
grant execute on function public.login_email_for_nick(text) to service_role;

-- Kontrol (hepsi şöyle dönmeli: anon_false = false, authenticated_false = false, service_role_true = true)
-- select
--   has_function_privilege('anon', 'public.login_email_for_nick(text)', 'execute') as anon_false,
--   has_function_privilege('authenticated', 'public.login_email_for_nick(text)', 'execute') as authenticated_false,
--   has_function_privilege('service_role', 'public.login_email_for_nick(text)', 'execute') as service_role_true;
