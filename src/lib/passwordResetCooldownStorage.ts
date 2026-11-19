import { readLastEmailAt, writeLastEmailAt } from "./cooldownStorage";

const STORAGE_KEY = "anivn.lastPasswordResetEmailAt";

/** Bu cihazda en son şifre yenileme e-postasının istendiği zaman (ms). Kayıt yoksa ya da tarayıcı depolaması kapalıysa null. */
export function readLastPasswordResetEmailAt(): number | null {
  return readLastEmailAt(STORAGE_KEY);
}

export function writeLastPasswordResetEmailAt(timestamp: number): void {
  writeLastEmailAt(STORAGE_KEY, timestamp);
}
