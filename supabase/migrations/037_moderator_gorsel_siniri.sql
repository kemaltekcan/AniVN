-- AniVN - Adım 37: görselli gönderi sınırı (5) moderatöre uygulanmaz.
-- NOT: Orijinal dosya kayboldu; bu dosya 24.12.2026'da canlı veritabanındaki tanımdan yeniden çıkarıldı.
-- Önce 001-036 çalıştırılmış olmalı. Tekrar çalıştırılabilir. (Tetikleyici 014'te kuruluyor.)

create or replace function public.enforce_post_image_limit()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.image_url is not null and not public.is_moderator_id(new.user_id) then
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
