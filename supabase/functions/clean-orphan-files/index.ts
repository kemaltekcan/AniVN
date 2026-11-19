// AniVN - Edge Function: sahipsiz dosya temizliği (haftada bir pg_cron çağırır)
// Hiçbir gönderiye ya da profile bağlı olmayan, 1 günden eski dosyaları depodan siler.
// Tespit SQL'de yapılır (orphan_storage_objects, 030); silme Storage API ile yapılır (SQL ile silmek diskte dosyayı bırakır).
// Güvenlik: sadece doğru "x-cron-secret" başlığıyla çağrılabilir (Supabase > Edge Functions > Secrets'ta CLEANUP_SECRET olarak tanımlı).
// Emniyet: bir seferde en fazla MAX_REMOVE_PER_BUCKET dosya silinir; fazlası çıkarsa hiçbir şey silinmez ve hata döner (bir hata yüzünden toplu silmeyi önler).
// { "dryRun": true } gönderilirse sadece sayar, silmez.
import { createClient } from "npm:@supabase/supabase-js@2";

const BUCKETS = ["post-images", "avatars"];
const MAX_REMOVE_PER_BUCKET = 200;
const REMOVE_BATCH_SIZE = 100;

function jsonResponse(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/** Süre farkından bilgi sızdırmayan karşılaştırma. */
function isSameSecret(given: string, expected: string): boolean {
  const encoder = new TextEncoder();
  const givenBytes = encoder.encode(given);
  const expectedBytes = encoder.encode(expected);
  let difference = givenBytes.length ^ expectedBytes.length;
  for (let index = 0; index < expectedBytes.length; index++) {
    difference |= (givenBytes[index] ?? 0) ^ expectedBytes[index];
  }
  return difference === 0;
}

/** Eski anahtar adı varsa onu, yoksa yeni biçimdeki "default" anahtarı okur. */
function readKey(legacyName: string, namedKeysName: string): string {
  const legacyKey = Deno.env.get(legacyName);
  if (legacyKey) return legacyKey;
  const namedKeys = Deno.env.get(namedKeysName);
  return namedKeys ? (JSON.parse(namedKeys).default ?? "") : "";
}

Deno.serve(async (request: Request) => {
  if (request.method !== "POST") return jsonResponse({ error: "Geçersiz istek." }, 405);

  const expectedSecret = Deno.env.get("CLEANUP_SECRET") ?? "";
  const givenSecret = request.headers.get("x-cron-secret") ?? "";
  if (expectedSecret.length < 16 || !isSameSecret(givenSecret, expectedSecret)) {
    return jsonResponse({ error: "Yetkisiz." }, 401);
  }

  let isDryRun = false;
  try {
    const body = await request.json();
    isDryRun = body?.dryRun === true;
  } catch {
    // Gövde yoksa gerçek çalıştırma
  }

  const projectUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const secretKey = readKey("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS");
  if (projectUrl === "" || secretKey === "") return jsonResponse({ error: "Sunucu ayarı eksik." }, 500);
  const adminClient = createClient(projectUrl, secretKey, { auth: { persistSession: false, autoRefreshToken: false } });

  // Önce hepsini say; biri sınırı aşarsa hiçbir şey silme.
  const orphansByBucket: Record<string, string[]> = {};
  for (const bucket of BUCKETS) {
    const { data, error } = await adminClient.rpc("orphan_storage_objects", { p_bucket: bucket });
    if (error) return jsonResponse({ error: `Liste alınamadı (${bucket}).` }, 500);
    const names = (data as { object_name: string }[]).map((row) => row.object_name);
    if (names.length > MAX_REMOVE_PER_BUCKET) {
      return jsonResponse({ error: `${bucket} içinde ${names.length} sahipsiz dosya var; sınır ${MAX_REMOVE_PER_BUCKET}. Hiçbir şey silinmedi, elle incele.` }, 409);
    }
    orphansByBucket[bucket] = names;
  }

  const counts: Record<string, number> = {};
  for (const bucket of BUCKETS) {
    const names = orphansByBucket[bucket];
    counts[bucket] = names.length;
    if (isDryRun) continue;
    for (let start = 0; start < names.length; start += REMOVE_BATCH_SIZE) {
      const { error } = await adminClient.storage.from(bucket).remove(names.slice(start, start + REMOVE_BATCH_SIZE));
      if (error) return jsonResponse({ error: `Silme başarısız (${bucket}).`, counts }, 500);
    }
  }
  return jsonResponse({ dryRun: isDryRun, orphanCounts: counts }, 200);
});
