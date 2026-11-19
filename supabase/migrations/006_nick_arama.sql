-- AniVN - Adım 4b: nick ile kullanıcı arama hızlandırma
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-005 çalıştırılmış olmalı.
-- Arama zaten indeks olmadan da çalışır; bu indeks kullanıcı sayısı arttığında aramayı hızlı tutar.

create extension if not exists pg_trgm with schema extensions;

create index profiles_nick_search on public.profiles using gin (nick extensions.gin_trgm_ops);
