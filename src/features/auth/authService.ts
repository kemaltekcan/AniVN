import { FunctionsHttpError } from "@supabase/supabase-js";
import { toIsoDate } from "../../domain/birthDate";
import { authDisplayName } from "../../domain/gender";
import { parseLoginIdentifier } from "../../domain/loginIdentifier";
import { remainingResetCooldownMinutes } from "../../domain/passwordReset";
import type { SignUpInput } from "../../domain/signUp";
import { readLastPasswordResetEmailAt, writeLastPasswordResetEmailAt } from "../../lib/passwordResetCooldownStorage";
import { supabase } from "../../lib/supabaseClient";

export type SignUpResult = {
  error: string | null;
  needsEmailConfirmation: boolean; // true ise kullanıcı e-postasındaki bağlantıya basmalı
};

/** Sadece açıkça "kullanılıyor" cevabında false döner; ağ hatasında kaydı engellemez (veritabanı zaten reddeder). */
async function isNickAvailable(nick: string): Promise<boolean> {
  const { data } = await supabase.rpc("nick_available", { p_nick: nick });
  return data !== false;
}

export async function signUp(input: SignUpInput): Promise<SignUpResult> {
  if (input.birthDate === null || input.gender === null) return { error: "Doğum tarihini ve cinsiyetini seç.", needsEmailConfirmation: false };
  if (!(await isNickAvailable(input.nick))) return { error: "Bu nick kullanılıyor.", needsEmailConfirmation: false };

  // Profil satırını veritabanındaki tetikleyici bu bilgilerden oluşturur.
  const { data, error } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: { data: { nick: input.nick, display_name: authDisplayName(input.nick, input.gender), birth_date: toIsoDate(input.birthDate), gender: input.gender } },
  });
  if (error) return { error: "Kayıt yapılamadı. Bilgileri kontrol edip tekrar dene.", needsEmailConfirmation: false };
  return { error: null, needsEmailConfirmation: data.session === null };
}

const WRONG_CREDENTIALS_MESSAGE = "Nick/e-posta ya da şifre hatalı.";
const SIGN_IN_UNAVAILABLE_MESSAGE = "Giriş şu an yapılamıyor. Biraz sonra tekrar dene.";

type NickSignInSession = { access_token: string; refresh_token: string };

/** Nick ile giriş: e-posta tarayıcıya inmez, sunucudaki "login-with-nick" fonksiyonu bulur. */
async function signInWithNick(nick: string, password: string): Promise<string | null> {
  const { data, error } = await supabase.functions.invoke<NickSignInSession>("login-with-nick", { body: { nick, password } });
  if (error) {
    const isWrongCredentials = error instanceof FunctionsHttpError && error.context.status === 401;
    return isWrongCredentials ? WRONG_CREDENTIALS_MESSAGE : SIGN_IN_UNAVAILABLE_MESSAGE;
  }
  if (!data) return SIGN_IN_UNAVAILABLE_MESSAGE;

  const { error: sessionError } = await supabase.auth.setSession({ access_token: data.access_token, refresh_token: data.refresh_token });
  return sessionError ? SIGN_IN_UNAVAILABLE_MESSAGE : null;
}

/** E-posta ya da nick ile giriş. Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function signIn(identifierText: string, password: string): Promise<string | null> {
  const identifier = parseLoginIdentifier(identifierText);
  if (identifier.kind === "nick") return signInWithNick(identifier.nick, password);

  const { error } = await supabase.auth.signInWithPassword({ email: identifier.email, password });
  return error ? WRONG_CREDENTIALS_MESSAGE : null;
}

export async function signOut(): Promise<void> {
  await supabase.auth.signOut();
}

/** Hesabı kalıcı silme isteği: kaydeder ve tüm cihazlardaki oturumları kapatır. Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function requestAccountDeletion(): Promise<string | null> {
  const { error } = await supabase.rpc("request_account_deletion");
  if (error) return "Hesap silme isteği gönderilemedi. Tekrar dene.";
  await supabase.auth.signOut({ scope: "global" });
  return null;
}

/** Giriş yapınca çağrılır: bekleyen bir silme isteği varsa iptal eder. Başarısız olursa sessizce geçilir. */
export async function cancelPendingAccountDeletion(): Promise<void> {
  await supabase.rpc("cancel_account_deletion");
}

const PASSWORD_RESET_RATE_LIMIT_CODE = "over_email_send_rate_limit";

/**
 * Şifre yenileme bağlantısını e-postaya gönderir. Bu cihazdan iki istek arasında beklenmesi gereken süre domain/passwordReset.ts içinde.
 * Hesap yoksa da başarılı görünür (e-postanın kayıtlı olup olmadığı açığa çıkmasın). Hata varsa Türkçe mesajı, yoksa null döndürür.
 */
export async function requestPasswordReset(email: string): Promise<string | null> {
  const waitMinutes = remainingResetCooldownMinutes(readLastPasswordResetEmailAt(), Date.now());
  if (waitMinutes > 0) return `Yeni bağlantı için ${waitMinutes} dakika sonra tekrar deneyebilirsin.`;

  // Bağlantı uygulamanın açık olduğu adrese döner; bu adres Supabase'te Authentication > URL Configuration > Redirect URLs listesinde olmalı.
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
  if (error) {
    return error.code === PASSWORD_RESET_RATE_LIMIT_CODE
      ? "Çok sık denendi. Biraz sonra tekrar dene."
      : "Bağlantı gönderilemedi. Tekrar dene.";
  }
  writeLastPasswordResetEmailAt(Date.now());
  return null;
}

/** Giriş yapmış kişinin e-postası; oturumda yoksa null. */
export async function fetchOwnEmail(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.email ?? null;
}

/**
 * Şifre yenileme bağlantısıyla açılan oturumda yeni şifreyi kaydeder ve diğer cihazlardaki oturumları kapatır.
 * Hata varsa Türkçe mesajı, yoksa null döndürür.
 */
export async function updatePassword(newPassword: string): Promise<string | null> {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) {
    if (error.code === "same_password") return "Yeni şifre eskisiyle aynı olamaz.";
    if (error.code === "weak_password") return "Bu şifre çok kolay tahmin ediliyor. Başka bir şifre seç.";
    return "Şifre kaydedilemedi. Bağlantının süresi dolmuş olabilir; yeni bir bağlantı isteyip tekrar dene.";
  }
  await supabase.auth.signOut({ scope: "others" }); // eski şifreyle açık kalan diğer oturumlar kapanır; başarısız olursa sessizce geçilir
  return null;
}
