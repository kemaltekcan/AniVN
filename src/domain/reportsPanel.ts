import type { ContentKind } from "./moderation";
import { REPORT_REASONS } from "./reports";

/** Şikayet edilebilen her şey (moderasyon sadece bir kısmını silebilir). */
export type ReportGroupKind = ContentKind | "user" | "message" | "conversation";

export const REPORT_KIND_LABELS: Record<ReportGroupKind, string> = {
  user: "Kullanıcı",
  post: "Gönderi",
  review: "İnceleme",
  post_comment: "Gönderi yorumu",
  review_comment: "İnceleme yorumu",
  message: "Mesaj",
  conversation: "Sohbet",
};

/** Bir içerik hakkındaki tek bir şikayet. */
export type ReportItem = {
  reporterNick: string;
  reason: string;
  details: string;
  createdAt: number; // milisaniye
};

/** Aynı içerik hakkındaki şikayetlerin toplandığı satır. */
export type ReportGroup = {
  targetKind: ReportGroupKind;
  targetId: string;
  reportedUserId: string;
  reportedNick: string;
  reportCount: number;
  lastReportedAt: number; // milisaniye
  contentSnapshot: string; // şikayet anındaki metin (kişi şikayetlerinde boş sayılır)
  targetExists: boolean; // içerik hâlâ duruyor mu
  isUserBanned: boolean; // şikayet edilen kişi şu an yazma yasaklı mı
  items: ReportItem[];
};

const CONTENT_KINDS: ContentKind[] = ["post", "review", "post_comment", "review_comment"];

/** Moderasyonun doğrudan silebildiği içerik türüyse onu, değilse (kişi, mesaj, sohbet) null döndürür. */
export function contentKindOf(kind: ReportGroupKind): ContentKind | null {
  return CONTENT_KINDS.find((contentKind) => contentKind === kind) ?? null;
}

function reasonLabel(reason: string): string {
  return REPORT_REASONS.find((option) => option.id === reason)?.label ?? reason;
}

/** "Spam ×2 · Hakaret" gibi, sebeplerin kaç kez seçildiğini gösteren kısa özet. */
export function summarizeReasons(items: ReportItem[]): string {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.reason, (counts.get(item.reason) ?? 0) + 1);
  return [...counts.entries()].map(([reason, count]) => (count > 1 ? `${reasonLabel(reason)} ×${count}` : reasonLabel(reason))).join(" · ");
}

export { reasonLabel };
