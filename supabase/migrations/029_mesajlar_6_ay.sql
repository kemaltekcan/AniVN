-- AniVN - Adım 29: 6 aydan eski mesajlar her gece otomatik silinir
-- Supabase panelinde SQL Editor > New query'ye yapıştırıp Run'a bas.
-- Önce 001-028 çalıştırılmış olmalı (008 şart). Kodla birlikte güncellenmesi gerekmez.
--
-- ÖNCE (tek sefer): pg_cron eklentisi açık olmalı. Bu dosya "create extension" ile açmayı dener.
--   Hata verirse: Supabase paneli > Database > Extensions > "pg_cron" ara > aç; sonra bu dosyayı tekrar çalıştır.
--
-- Neler değişir:
--   * delete_old_messages(): 6 aydan eski mesajları siler; ardından hiç mesajı kalmayan sohbetleri de siler.
--       Neden: mesajı kalmayan sohbet kutuda görünmez ama aynı iki kişinin yeniden mesaj isteği göndermesini engellerdi.
--       Sonuç: 6 ay hiç yazışmayan iki kişi tekrar yazışmak isterse yeniden mesaj isteği (ilk mesaj en fazla 20 karakter) gerekir.
--       Şikayet edilmiş mesajların kaydı (snapshot) şikayet tablosunda durur; bu temizlikten etkilenmez.
--   * Her gece 03:00'te (GMT; Türkiye saatiyle 06:00) otomatik çalışır (pg_cron her zaman GMT kullanır).
--   * Haftalık bir iş de pg_cron'un kendi çalışma geçmişini 7 günden eskiyse temizler (yoksa kendisi şişer).
--
-- Bu dosya TEKRAR ÇALIŞTIRILABİLİR. Sunucuda çalıştırılmadan yazıldı; hata alırsan mesajı olduğu gibi gönder.

create or replace function public.delete_old_messages()
returns void language plpgsql security definer set search_path = '' as $$
begin
  delete from public.messages where created_at < now() - interval '6 months';

  delete from public.conversations c
  where not exists (select 1 from public.messages m where m.conversation_id = c.id);
end;
$$;

-- Sadece zamanlanmış iş (ve SQL Editor) çağırabilir; uygulama kullanıcıları çağıramaz.
revoke all on function public.delete_old_messages() from public, anon, authenticated;

create extension if not exists pg_cron;

select cron.schedule('delete-old-messages', '0 3 * * *', $$select public.delete_old_messages()$$);
select cron.schedule('purge-cron-history', '0 4 * * 0', $$delete from cron.job_run_details where end_time < now() - interval '7 days'$$);

-- Şu an birikmiş 6 aydan eski mesaj varsa bir kez temizle
select public.delete_old_messages();

-- Kontroller:
-- 1) İş kayıtlı mı? (delete-old-messages ve purge-cron-history satırları, active = true)
-- select jobname, schedule, active from cron.job order by jobname;
-- 2) Son çalışmalar (ertesi gün bak; status = succeeded olmalı)
-- select j.jobname, d.status, d.return_message, d.start_time from cron.job_run_details d join cron.job j using (jobid) order by d.start_time desc limit 5;
-- 3) 6 aydan eski mesaj kaldı mı? (0)
-- select count(*) from public.messages where created_at < now() - interval '6 months';
