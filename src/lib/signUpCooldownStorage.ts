import { readLastEmailAt, writeLastEmailAt } from "./cooldownStorage";

const STORAGE_KEY = "anivn.lastSignUpEmailAt";

/** Bu cihazda en son doğrulama e-postasının istendiği zaman (ms). Kayıt yoksa ya da tarayıcı depolaması kapalıysa null. */
export function readLastSignUpEmailAt(): number | null {
  return readLastEmailAt(STORAGE_KEY);
}

export function writeLastSignUpEmailAt(timestamp: number): void {
  writeLastEmailAt(STORAGE_KEY, timestamp);
}
