import { remainingCooldownMinutes as remainingMinutes } from "./cooldown";

/** Aynı cihazdan iki doğrulama e-postası arasında beklenmesi gereken süre. */
export const SIGN_UP_EMAIL_COOLDOWN_MINUTES = 15;

/** Son doğrulama e-postasından (ms) bugüne göre kalan bekleme süresi (dakika). Beklemiyorsa 0. */
export function remainingCooldownMinutes(lastSentAt: number | null, now: number): number {
  return remainingMinutes(lastSentAt, now, SIGN_UP_EMAIL_COOLDOWN_MINUTES);
}
