// AniVN - Edge Function: nick + şifre ile giriş
// Tarayıcı nick ve şifreyi gönderir; e-posta sunucuda bulunur ve tarayıcıya HİÇ dönmez.
// Başarılıysa oturum belirteçleri (access_token, refresh_token) döner; istemci bunlarla oturumu açar.
// Gerekli veritabanı fonksiyonu: 024_nick_ile_giris.sql (login_email_for_nick, sadece service_role çalıştırır).
// Anahtarları Supabase fonksiyona kendisi verir; hiçbir anahtarı elle yazma ya da paylaşma.
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const NICK_PATTERN = /^[a-z0-9_]{3,20}$/;
const MAX_PASSWORD_LENGTH = 200;
// Nick yok ile şifre yanlış aynı cevabı alır (nick'in var olup olmadığı sızmasın)
const WRONG_CREDENTIALS_MESSAGE = "Nick/e-posta ya da şifre hatalı.";

function jsonResponse(body: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
  });
}

/** Eski anahtar adı varsa onu, yoksa yeni biçimdeki "default" anahtarı okur. */
function readKey(legacyName: string, namedKeysName: string): string {
  const legacyKey = Deno.env.get(legacyName);
  if (legacyKey) return legacyKey;
  const namedKeys = Deno.env.get(namedKeysName);
  return namedKeys ? (JSON.parse(namedKeys).default ?? "") : "";
}

const CLIENT_OPTIONS = { auth: { persistSession: false, autoRefreshToken: false } };

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: CORS_HEADERS });
  if (request.method !== "POST") return jsonResponse({ error: "Geçersiz istek." }, 405);

  let body: { nick?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Geçersiz istek." }, 400);
  }

  const nick = typeof body.nick === "string" ? body.nick.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!NICK_PATTERN.test(nick) || password === "" || password.length > MAX_PASSWORD_LENGTH) {
    return jsonResponse({ error: WRONG_CREDENTIALS_MESSAGE }, 401);
  }

  const projectUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const secretKey = readKey("SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_SECRET_KEYS");
  const publicKey = readKey("SUPABASE_ANON_KEY", "SUPABASE_PUBLISHABLE_KEYS");
  if (projectUrl === "" || secretKey === "" || publicKey === "") {
    return jsonResponse({ error: "Giriş şu an yapılamıyor. Biraz sonra tekrar dene." }, 500);
  }

  // 1) Nick'ten e-postayı bul (sadece service_role çalıştırabilir)
  const adminClient = createClient(projectUrl, secretKey, CLIENT_OPTIONS);
  const { data: email, error: lookupError } = await adminClient.rpc("login_email_for_nick", { p_nick: nick });
  if (lookupError) return jsonResponse({ error: "Giriş şu an yapılamıyor. Biraz sonra tekrar dene." }, 500);
  if (typeof email !== "string" || email === "") return jsonResponse({ error: WRONG_CREDENTIALS_MESSAGE }, 401);

  // 2) Normal e-posta + şifre girişi (Supabase şifreyi doğrular)
  const signInClient = createClient(projectUrl, publicKey, CLIENT_OPTIONS);
  const { data, error: signInError } = await signInClient.auth.signInWithPassword({ email, password });
  if (signInError || !data.session) return jsonResponse({ error: WRONG_CREDENTIALS_MESSAGE }, 401);

  return jsonResponse(
    { access_token: data.session.access_token, refresh_token: data.session.refresh_token },
    200,
  );
});
