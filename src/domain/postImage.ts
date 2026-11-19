// Gönderi görseli: akışta küçük önizleme (thumb) gösterilir, dokununca büyük dosya açılır.
// Boyut sınırı depo ayarıyla (014_gonderi_gorseli.sql) aynı olmalı; yoksa yükleme sunucuda reddedilir.
export const POST_IMAGE_MAX_SIDE = 1024; // piksel; en uzun kenar
export const POST_IMAGE_MAX_BYTES = 100 * 1024;
export const POST_THUMB_MAX_SIDE = 400;
export const POST_THUMB_MAX_BYTES = 25 * 1024;
// Dosya sınırına sığana kadar sırayla denenen kalite değerleri.
export const POST_IMAGE_QUALITIES = [0.8, 0.7, 0.6, 0.5, 0.4];
