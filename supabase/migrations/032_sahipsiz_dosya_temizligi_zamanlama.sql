-- 032: Sahipsiz dosya temizliğini haftalık zamanlar (pg_cron + pg_net).
-- Her Pazar 02:00 GMT'de (TR 05:00) 'clean-orphan-files' Edge Function'ını çağırır.
--
-- Ön koşullar: 030 çalıştırılmış, Edge Function oluşturulmuş,
-- CLEANUP_SECRET gizli değeri Edge Function'a tanımlanmış olmalı.
--
-- Çalıştırmadan önce yer tutucuları değiştir (değerleri repoya yükleme):
--   PROJE_KODU : Supabase proje referans kimliği
--   GIZLI_KOD  : CLEANUP_SECRET ile aynı değer
-- ============================================================

create extension if not exists pg_net;
create extension if not exists pg_cron;

select cron.schedule(
  'clean-orphan-files',
  '0 2 * * 0', -- her Pazar 02:00 GMT (Türkiye saatiyle 05:00)
  $$
  select net.http_post(
    -->>> 1) buradaki PROJE_KODU yazısını değiştir:
    url := 'https://PROJE_KODU.supabase.co/functions/v1/clean-orphan-files',
    -->>> 2) buradaki GIZLI_KOD yazısını değiştir:
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'GIZLI_KOD'),
    body := '{}'::jsonb
  )
  $$
);

-- Kontrol: iş kayıtlı mı? (clean-orphan-files satırı, active = true)
-- select jobname, schedule, active from cron.job where jobname = 'clean-orphan-files';
-- Çalıştıktan sonra sonuç (status_code 200 olmalı): select status_code, content from net._http_response order by created desc limit 3;
