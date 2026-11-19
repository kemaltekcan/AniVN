/** Silme isteğinden sonra kullanıcı bu kadar gün içinde tekrar giriş yapmazsa hesap kalıcı olarak silinir (sunucudaki 030 ile aynı olmalı). */
export const ACCOUNT_DELETION_GRACE_DAYS = 7;

/** Silmeyi onaylamak için yazılması gereken kelime. */
export const ACCOUNT_DELETION_CONFIRM_WORD = "ONAY";

export function isDeletionConfirmed(typedText: string): boolean {
  return typedText.trim() === ACCOUNT_DELETION_CONFIRM_WORD;
}
