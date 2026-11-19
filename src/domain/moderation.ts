import { MAX_MODERATION_REASON_LENGTH, MIN_MODERATION_REASON_LENGTH } from "./rules";

/** Moderatörün silebileceği içerik türleri. */
export type ContentKind = "post" | "review" | "post_comment" | "review_comment";

/** Moderasyonun uygulanabileceği şeyler: bir içerik ya da bir kişi. */
export type ModerationKind = ContentKind | "user";

export type BanDuration = "1d" | "7d" | "30d" | "permanent";

export const BAN_DURATIONS: { id: BanDuration; label: string }[] = [
  { id: "1d", label: "1 gün" },
  { id: "7d", label: "7 gün" },
  { id: "30d", label: "30 gün" },
  { id: "permanent", label: "Kalıcı" },
];

/** Veritabanı yazma yasağı olan kişinin yazmasını reddederse servisler bu metni hata olarak görür. */
export const WRITING_BANNED_ERROR = "writing_banned";
export const WRITING_BANNED_MESSAGE = "Yazma yasağın var, şu an bunu yapamazsın.";

/** Yazma yasağı: kişi okuyabilir, puan verebilir; ama yazı yazamaz. */
export type WritingBan = {
  isPermanent: boolean;
  bannedUntil: number | null; // milisaniye; kalıcıysa boş
  reason: string;
};

/** Moderatörün bir kişi hakkında gördüğü durum. */
export type UserModerationStatus = {
  isModerator: boolean; // moderatörlere işlem uygulanamaz
  ban: WritingBan | null;
};

/** Moderatörün formda yaptığı seçimler. */
export type ModerationChoices = {
  deleteContent: boolean; // sadece içerik türlerinde
  clearBio: boolean; // sadece kişide
  clearAvatar: boolean; // sadece kişide
  liftBan: boolean; // sadece kişide, kişi yasaklıysa
  banEnabled: boolean;
  banDuration: BanDuration;
};

export const NO_CHOICES: ModerationChoices = {
  deleteContent: false,
  clearBio: false,
  clearAvatar: false,
  liftBan: false,
  banEnabled: false,
  banDuration: "1d",
};

export function hasAnyChoice(choices: ModerationChoices): boolean {
  return choices.deleteContent || choices.clearBio || choices.clearAvatar || choices.liftBan || choices.banEnabled;
}

export function validateModerationReason(reason: string): string | null {
  if (reason.length < MIN_MODERATION_REASON_LENGTH) return `Sebep en az ${MIN_MODERATION_REASON_LENGTH} karakter olmalı.`;
  if (reason.length > MAX_MODERATION_REASON_LENGTH) return `Sebep en fazla ${MAX_MODERATION_REASON_LENGTH} karakter olabilir.`;
  return null;
}

const CONTENT_DELETE_SUMMARIES: Record<ContentKind, string> = {
  post: "Gönderi silinecek",
  review: "İncelemenin metni silinecek (puan listede kalır)",
  post_comment: "Yorum silinecek",
  review_comment: "Yorum silinecek",
};

function banDurationLabel(duration: BanDuration): string {
  return BAN_DURATIONS.find((option) => option.id === duration)?.label ?? duration;
}

/** Onay penceresinde gösterilecek, seçilen işlemlerin kısa özeti. */
export function summarizeChoices(kind: ModerationKind, choices: ModerationChoices): string[] {
  const lines: string[] = [];
  if (choices.deleteContent && kind !== "user") lines.push(CONTENT_DELETE_SUMMARIES[kind]);
  if (choices.clearBio) lines.push("Biyografi temizlenecek");
  if (choices.clearAvatar) lines.push("Profil fotoğrafı kaldırılacak");
  if (choices.liftBan) lines.push("Yazma yasağı kaldırılacak");
  if (choices.banEnabled) lines.push(`Yazma yasağı: ${banDurationLabel(choices.banDuration)}`);
  return lines;
}

/** Yasağın ne zamana kadar sürdüğü: "kalıcı" ya da "15 Aralık 2026 14:30 tarihine kadar". */
export function describeBanEnd(ban: WritingBan): string {
  if (ban.isPermanent || ban.bannedUntil === null) return "kalıcı";
  const formatted = new Date(ban.bannedUntil).toLocaleString("tr-TR", { dateStyle: "long", timeStyle: "short" });
  return `${formatted} tarihine kadar`;
}
