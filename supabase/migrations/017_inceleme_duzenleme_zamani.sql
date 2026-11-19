-- AniVN - Adım 017: incelemesi ya da puanı düzenlenen eser Keşfet'te yeniden "yeni paylaşılmış" olur.
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas. Tekrar çalıştırılabilir.
--
-- Eski kural: inceleme zamanı yalnızca inceleme ilk yazıldığında kaydedilirdi, düzenleme zamanı değiştirmezdi.
-- Yeni kural (inceleme boş değilse):
--   - ilk yazılışta                          -> şimdi
--   - inceleme metni değişince               -> şimdi
--   - puan değişince                         -> şimdi
--   - başka bir şey değişince (öne çıkarma, tarihler) -> eski zaman kalır
-- İnceleme boşaltılırsa zaman yine boşalır.

create or replace function public.set_review_time()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.review = '' then
    new.reviewed_at := null;
  elsif tg_op = 'INSERT'
        or old.review = ''
        or new.review is distinct from old.review
        or new.rating is distinct from old.rating then
    new.reviewed_at := now();
  else
    new.reviewed_at := old.reviewed_at;
  end if;
  return new;
end;
$$;

-- Tetikleyici 003'te zaten bağlı; fonksiyon yenilenince kendiliğinden yeni kuralı kullanır.
-- Kontrol: aşağıdaki sorgu 'true' dönmeli.
-- select pg_get_functiondef('public.set_review_time'::regproc) like '%rating is distinct from%';
