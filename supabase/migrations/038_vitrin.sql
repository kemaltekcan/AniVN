-- Profil vitrini: kullanıcı listesinden en fazla 3 eseri seçip sırasını belirler.
-- showcase_slot boşsa eser seçilmemiştir; hiç seçim yoksa uygulama ilk eklenen 3 eseri gösterir.
-- Sütuna doğrudan yazma izni verilmez; seçim sadece set_showcase() ile yapılır.

alter table public.library_entries
  add column if not exists showcase_slot smallint check (showcase_slot between 1 and 3);

create or replace function public.set_showcase(entry_ids uuid[])
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not_signed_in';
  end if;
  if coalesce(cardinality(entry_ids), 0) > 3 then
    raise exception 'too_many_showcase_entries';
  end if;

  update library_entries set showcase_slot = null
  where user_id = auth.uid() and showcase_slot is not null;

  update library_entries set showcase_slot = array_position(entry_ids, id)
  where user_id = auth.uid() and id = any(entry_ids);
end;
$$;

revoke all on function public.set_showcase(uuid[]) from public, anon;
grant execute on function public.set_showcase(uuid[]) to authenticated;
