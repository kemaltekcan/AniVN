// Uygulama kuralları. Veritabanına geçince aynı değerler sunucuda da kullanılacak.

export const MAX_STARS = 10;
export const MAX_REVIEW_LENGTH = 1500;
export const MAX_DISPLAY_NAME_LENGTH = 20;
export const MAX_BIO_LENGTH = 150;
export const MAX_POST_LENGTH = 500;
export const MAX_COMMENT_LENGTH = 140;
export const MAX_MESSAGE_LENGTH = 500;
export const FIRST_MESSAGE_MAX_LENGTH = 20; // ilk mesaj (mesaj isteği); kabul edilince mesajlar MAX_MESSAGE_LENGTH olur (sunucu da zorlar: 025)
export const MAX_REPORT_DETAILS_LENGTH = 300;
export const MIN_MODERATION_REASON_LENGTH = 5; // moderasyon sebebi (sunucu da zorlar: 034)
export const MAX_MODERATION_REASON_LENGTH = 300;
export const MAX_POST_IMAGES = 5; // kullanıcı başına en fazla görselli gönderi sayısı
export const MINIMUM_AGE = 13; // kayıt için en az yaş (sunucu da zorlar: 023)
export const ADULT_AGE = 18; // yetişkin sınırı: +18 eserler ve kişi önerileri (sadece yetişkinler birbirine önerilir)
export const MAXIMUM_AGE = 100; // kayıtta kabul edilen en büyük yaş (sunucu da zorlar)
export const PASSWORD_MIN_LENGTH = 6; // Supabase'te Authentication > Sign In / Providers > Email > Minimum password length ile aynı ya da daha düşük olmalı
export const NICK_PATTERN = /^[a-z0-9_]{3,20}$/;

const LINK_PATTERN =
  /(https?:|www\.|[a-z0-9-]\.(com|net|org|io|me|tr|co|ly|gg|xyz|app|dev|info|tv|ru|to|cc|gl|be)\b)/i;

export function containsLink(text: string): boolean {
  return LINK_PATTERN.test(text);
}
