import { timeAgo } from "./format";
import type { PersonSummary } from "./types";

export type RelationshipKind = "friend" | "confidant";

export const RELATIONSHIP_KINDS: RelationshipKind[] = ["friend", "confidant"];

export const RELATIONSHIP_LABELS: Record<RelationshipKind, string> = {
  friend: "Arkadaş",
  confidant: "✨ Sırdaş",
};

/** Kurulmuş bir ilişki. lastSeenAt (milisaniye): çevrim içi bilgisi; görmeye iznimiz yoksa ya da hiç kaydı yoksa null. */
export type Relationship = {
  id: string;
  person: PersonSummary; // ilişkideki diğer kişi
  kind: RelationshipKind;
  createdAt: number;
  lastSeenAt: number | null;
};

/** Bana gelen, henüz yanıtlanmamış ilişki isteği. */
export type RelationshipOffer = {
  id: string;
  person: PersonSummary; // isteği gönderen kişi
  kind: RelationshipKind;
  createdAt: number;
};

/** Giriş yapan kullanıcı ile başka bir kişi arasındaki durum (sunucudan gelir). */
export type RelationshipStatus = {
  iFollow: boolean;
  followsMe: boolean;
  kind: RelationshipKind | null; // aramızda ilişki varsa türü
  offerFromMe: boolean; // ben istek gönderdim (bekliyor ya da reddedildi; reddedildiği gösterilmez)
  offerToMe: boolean; // o bana bekleyen bir istek gönderdi
};

export type OfferAvailability = "can_offer" | "need_mutual_follow" | "offer_sent" | "offer_received" | "related";

/** Profildeki "İstek gönder" düğmesinin durumu. */
export function offerAvailability(status: RelationshipStatus): OfferAvailability {
  if (status.kind !== null) return "related";
  if (status.offerFromMe) return "offer_sent";
  if (status.offerToMe) return "offer_received";
  return status.iFollow && status.followsMe ? "can_offer" : "need_mutual_follow";
}

// Uygulama açıkken dakikada bir "buradayım" bilgisi gönderilir; bu süre içinde görülen kişi çevrim içi sayılır.
export const ONLINE_WINDOW_MS = 2 * 60 * 1000;

export function isOnline(lastSeenAt: number | null, now: number = Date.now()): boolean {
  return lastSeenAt !== null && now - lastSeenAt <= ONLINE_WINDOW_MS;
}

/** İlişki satırındaki çevrim içi yazısı: "Çevrim içi", "5 dk önce aktif"; bilgi yoksa boş. */
export function describePresence(lastSeenAt: number | null, now: number = Date.now()): string {
  if (lastSeenAt === null) return "";
  if (isOnline(lastSeenAt, now)) return "Çevrim içi";
  const ago = timeAgo(lastSeenAt, now);
  return ago === "az önce" ? "az önce aktif" : `${ago} önce aktif`;
}

/**
 * Sıralama: önce çevrim içi olanlar, sonra en yakın zamanda aktif olanlar; son görülmesi bilinmeyenler (ya da görmeye iznimiz
 * olmayanlar) en sonda, yeni kurulan ilişki üstte.
 */
export function sortRelationships(relationships: Relationship[], now: number = Date.now()): Relationship[] {
  return [...relationships].sort((a, b) => {
    const aOnline = isOnline(a.lastSeenAt, now);
    const bOnline = isOnline(b.lastSeenAt, now);
    if (aOnline !== bOnline) return aOnline ? -1 : 1;
    if (a.lastSeenAt !== null && b.lastSeenAt !== null) return b.lastSeenAt - a.lastSeenAt;
    if (a.lastSeenAt !== null) return -1;
    if (b.lastSeenAt !== null) return 1;
    return b.createdAt - a.createdAt;
  });
}
