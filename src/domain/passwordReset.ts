import { remainingCooldownMinutes } from "./cooldown";
import { PASSWORD_MIN_LENGTH } from "./rules";

/** Aynı cihazdan iki şifre yenileme e-postası arasında beklenmesi gereken süre (Brevo'nun günlük e-posta hakkını korur). */
export const PASSWORD_RESET_COOLDOWN_MINUTES = 2;

/** Son şifre yenileme e-postasından (ms) bugüne göre kalan bekleme süresi (dakika). Beklemiyorsa 0. */
export function remainingResetCooldownMinutes(lastSentAt: number | null, now: number): number {
  return remainingCooldownMinutes(lastSentAt, now, PASSWORD_RESET_COOLDOWN_MINUTES);
}

/** Uygulama açılırken adres çubuğundaki e-posta bağlantısından anlaşılan durum. */
export type StartupLink = {
  isPasswordRecovery: boolean; // şifre yenileme bağlantısıyla gelindi
  hasLinkError: boolean; // e-postadaki bağlantı geçersiz ya da süresi dolmuş
};

/** hash: adres çubuğundaki "#" ile başlayan kısım (Supabase bağlantıdaki bilgileri burada gönderir). */
export function readStartupLink(hash: string): StartupLink {
  const params = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash);
  return {
    isPasswordRecovery: params.get("type") === "recovery" && params.has("access_token"),
    hasLinkError: params.has("error_code") || params.get("error") === "access_denied",
  };
}

/** "kemal@gmail.com" -> "k***@gmail.com" (e-posta ekranda tam görünmesin). */
export function maskEmail(email: string): string {
  const atIndex = email.indexOf("@");
  if (atIndex < 1) return email;
  return `${email[0]}***${email.slice(atIndex)}`;
}

/** Hata varsa Türkçe mesajı, yoksa null döndürür. */
export function validateNewPassword(password: string, repeatedPassword: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) return `Şifre en az ${PASSWORD_MIN_LENGTH} karakter olmalı.`;
  if (password !== repeatedPassword) return "Şifreler aynı değil.";
  return null;
}
