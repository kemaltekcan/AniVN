/** Bu cihazda, verilen anahtarla en son e-postanın istendiği zaman (ms). Kayıt yoksa ya da tarayıcı depolaması kapalıysa null. */
export function readLastEmailAt(storageKey: string): number | null {
  try {
    const stored = window.localStorage.getItem(storageKey);
    if (stored === null) return null;
    const parsed = Number(stored);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null; // özel gezinme ya da depolama kapalı: kısıt uygulanamaz, işlem yine de çalışır
  }
}

export function writeLastEmailAt(storageKey: string, timestamp: number): void {
  try {
    window.localStorage.setItem(storageKey, String(timestamp));
  } catch {
    // Depolama kapalıysa sessizce geç
  }
}
