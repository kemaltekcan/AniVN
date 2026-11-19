import type { Relationship, RelationshipKind, RelationshipOffer, RelationshipStatus } from "../../domain/relationships";
import { supabase } from "../../lib/supabaseClient";
import { failed, succeeded } from "../../lib/serviceResult";
import type { ServiceResult } from "../../lib/serviceResult";
import { PERSON_COLUMNS, mapPersonRow, unknownPerson } from "../profile/personRows";
import type { PersonRow } from "../profile/personRows";

const LIST_LIMIT = 200;

// Veritabanı fonksiyonlarının fırlattığı hata metinleri ve kullanıcıya gösterilecek karşılıkları.
const ERROR_TEXTS: Record<string, string> = {
  not_mutual: "İstek için birbirinizi takip etmeniz gerekir.",
  already_related: "Aranızda zaten bir ilişki var.",
  already_offered: "Bu kişiye zaten istek gönderdin.",
  offer_from_them: "Bu kişi sana zaten istek göndermiş. Profilindeki İstekler bölümünden yanıtlayabilirsin.",
  offer_not_found: "İstek artık yok.",
  not_found: "Kişi bulunamadı.",
  relationship_not_found: "İlişki zaten kaldırılmış.",
};

function errorText(message: string, fallback: string): string {
  return ERROR_TEXTS[message] ?? fallback;
}

type RelationshipRow = {
  id: string;
  kind: RelationshipKind;
  created_at: string;
  user_low: string;
  user_high: string;
  low: PersonRow | null;
  high: PersonRow | null;
};

/**
 * Bir kişinin ilişkileri. Çevrim içi bilgisi (lastSeenAt) sadece veritabanı izin veriyorsa gelir:
 * kişinin kendisi ve ilişkisi olduğu kişiler görebilir; başkaları için null kalır. Bilgi alınamazsa liste yine gelir.
 */
export async function fetchRelationships(userId: string): Promise<ServiceResult<Relationship[]>> {
  const { data, error } = await supabase
    .from("relationships")
    .select(`id, kind, created_at, user_low, user_high, low:profiles!user_low(${PERSON_COLUMNS}), high:profiles!user_high(${PERSON_COLUMNS})`)
    .or(`user_low.eq.${userId},user_high.eq.${userId}`)
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) return failed("İlişkiler yüklenemedi.");

  const rows = data as unknown as RelationshipRow[];
  const others = rows.map((row) => {
    const otherId = row.user_low === userId ? row.user_high : row.user_low;
    const otherRow = row.user_low === userId ? row.high : row.low;
    return { row, person: otherRow ? mapPersonRow(otherRow) : unknownPerson(otherId) };
  });

  const lastSeenById = new Map<string, number>();
  if (others.length > 0) {
    const presence = await supabase.from("presence").select("user_id, last_seen_at").in("user_id", others.map(({ person }) => person.id));
    if (!presence.error) {
      for (const entry of presence.data as { user_id: string; last_seen_at: string }[]) lastSeenById.set(entry.user_id, new Date(entry.last_seen_at).getTime());
    }
  }

  return succeeded(others.map(({ row, person }) => ({
    id: row.id,
    person,
    kind: row.kind,
    createdAt: new Date(row.created_at).getTime(),
    lastSeenAt: lastSeenById.get(person.id) ?? null,
  })));
}

type OfferRow = { id: string; kind: RelationshipKind; created_at: string; proposer_id: string; proposer: PersonRow | null };

/** Bana gelen bekleyen istekler, en yeni üstte. */
export async function fetchIncomingOffers(userId: string): Promise<ServiceResult<RelationshipOffer[]>> {
  const { data, error } = await supabase
    .from("relationship_offers")
    .select(`id, kind, created_at, proposer_id, proposer:profiles!proposer_id(${PERSON_COLUMNS})`)
    .eq("recipient_id", userId)
    .eq("status", "pending")
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) return failed("İstekler yüklenemedi.");
  return succeeded((data as unknown as OfferRow[]).map((row) => ({
    id: row.id,
    person: row.proposer ? mapPersonRow(row.proposer) : unknownPerson(row.proposer_id),
    kind: row.kind,
    createdAt: new Date(row.created_at).getTime(),
  })));
}

/** Profildeki "İstekler" düğmesinin kırmızı sayısı: henüz görülmemiş bekleyen istekler. */
export async function fetchUnseenOfferCount(): Promise<ServiceResult<number>> {
  const { data, error } = await supabase.rpc("my_unseen_offer_count");
  if (error) return failed("İstek sayısı yüklenemedi.");
  return succeeded(Number(data));
}

/** "İstekler" ekranı açılınca çağrılır; bekleyen isteklerin hepsi görülmüş sayılır. */
export async function markOffersSeen(): Promise<string | null> {
  const { error } = await supabase.rpc("mark_offers_seen");
  return error ? "İstekler görüldü olarak işaretlenemedi." : null;
}

/** Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function sendOffer(recipientId: string, kind: RelationshipKind): Promise<string | null> {
  const { error } = await supabase.rpc("send_relationship_offer", { p_recipient_id: recipientId, p_kind: kind });
  return error ? errorText(error.message, "İstek gönderilemedi. Tekrar dene.") : null;
}

export async function respondToOffer(offerId: string, accept: boolean): Promise<string | null> {
  const { error } = await supabase.rpc("respond_relationship_offer", { p_offer_id: offerId, p_accept: accept });
  return error ? errorText(error.message, accept ? "İstek kabul edilemedi. Tekrar dene." : "İstek reddedilemedi. Tekrar dene.") : null;
}

export async function removeRelationship(otherId: string): Promise<string | null> {
  const { error } = await supabase.rpc("remove_relationship", { p_other_id: otherId });
  return error ? errorText(error.message, "İlişki kaldırılamadı. Tekrar dene.") : null;
}

type StatusRow = { i_follow: boolean; follows_me: boolean; kind: RelationshipKind | null; offer_from_me: boolean; offer_to_me: boolean };

export async function fetchRelationshipStatus(otherId: string): Promise<ServiceResult<RelationshipStatus>> {
  const { data, error } = await supabase.rpc("relationship_status", { p_other_id: otherId });
  const row = (data as StatusRow[] | null)?.[0];
  if (error || !row) return failed("İlişki durumu yüklenemedi.");
  return succeeded({ iFollow: row.i_follow, followsMe: row.follows_me, kind: row.kind, offerFromMe: row.offer_from_me, offerToMe: row.offer_to_me });
}

/** "Buradayım" bilgisini sunucuya yazar. Hata önemsizdir; bir sonraki denemede yeniden yazılır. */
export async function touchPresence(): Promise<void> {
  await supabase.rpc("touch_presence");
}
