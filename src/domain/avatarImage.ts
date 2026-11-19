// Profil fotoğrafı: ortadan kare kırpılır ve küçük tutulur.
// Profil fotoğrafı en fazla 104 piksellik alanda gösterilir; 3 kat yoğunluklu telefon ekranları için 320 piksel yeter.
export const AVATAR_SIZE = 320; // piksel
// Depo ayarıyla (013_profil_fotografi_siniri.sql) aynı olmalı; yoksa yükleme sunucuda reddedilir.
export const MAX_AVATAR_FILE_BYTES = 100 * 1024;
// Dosya sınırına sığana kadar sırayla denenen kalite değerleri.
export const AVATAR_QUALITIES = [0.8, 0.7, 0.6, 0.5, 0.4];

/** Görselin ortasından alınacak en büyük kare. */
export function centerSquareCrop(width: number, height: number): { x: number; y: number; side: number } {
  const side = Math.min(width, height);
  return { x: Math.round((width - side) / 2), y: Math.round((height - side) / 2), side };
}
