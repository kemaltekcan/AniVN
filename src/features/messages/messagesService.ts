import { WRITING_BANNED_ERROR, WRITING_BANNED_MESSAGE } from "../../domain/moderation";
import { FIRST_MESSAGE_MAX_LENGTH } from "../../domain/rules";
import type { Conversation, ConversationSummary, Message } from "../../domain/types";
import { supabase } from "../../lib/supabaseClient";
import { failed, succeeded } from "../../lib/serviceResult";
import type { ServiceResult } from "../../lib/serviceResult";
import { CONVERSATION_COLUMNS, MESSAGE_COLUMNS, mapConversationRow, mapConversationSummaryRow, mapMessageRow } from "./messageRows";
import type { ConversationRow, ConversationSummaryRow, MessageRow } from "./messageRows";

const MESSAGE_LIMIT = 100;
const UNIQUE_VIOLATION = "23505";
const INSUFFICIENT_PRIVILEGE = "42501";

/** Mesaj kutusu: sohbetler en son mesaja göre, en yenisi üstte. */
export async function fetchConversations(): Promise<ServiceResult<ConversationSummary[]>> {
  const { data, error } = await supabase.rpc("my_conversations");
  if (error) return failed("Sohbetler yüklenemedi.");
  return succeeded((data as unknown as ConversationSummaryRow[]).map(mapConversationSummaryRow));
}

/** Okunmamış mesaj sayısı (tüm sohbetlerde, mesaj istekleri dahil). */
export async function fetchUnreadMessageCount(): Promise<ServiceResult<number>> {
  const { data, error } = await supabase.rpc("my_unread_message_count");
  if (error) return failed("Okunmamış mesaj sayısı yüklenemedi.");
  return succeeded(Number(data));
}

export async function fetchConversation(conversationId: string, userId: string): Promise<ServiceResult<Conversation>> {
  const { data, error } = await supabase.from("conversations").select(CONVERSATION_COLUMNS).eq("id", conversationId).maybeSingle();
  if (error) return failed("Sohbet yüklenemedi.");
  if (!data) return failed("Sohbet bulunamadı.");
  return succeeded(mapConversationRow(data as unknown as ConversationRow, userId));
}

/** Sohbetin en son mesajları, eskiden yeniye sıralı. Sildiğim zamandan önceki mesajları sunucu göndermez. */
export async function fetchMessages(conversationId: string): Promise<ServiceResult<Message[]>> {
  const { data, error } = await supabase
    .from("messages")
    .select(MESSAGE_COLUMNS)
    .eq("conversation_id", conversationId)
    .order("created_at", { ascending: false })
    .limit(MESSAGE_LIMIT);
  if (error) return failed("Mesajlar yüklenemedi.");
  return succeeded((data as unknown as MessageRow[]).map(mapMessageRow).reverse());
}

/** İki kişi arasındaki sohbetin kimliği; hiç sohbet yoksa null. */
export async function findConversationWith(userId: string, otherUserId: string): Promise<ServiceResult<string | null>> {
  const { data, error } = await supabase
    .from("conversations")
    .select("id")
    .or(`and(requester_id.eq.${userId},recipient_id.eq.${otherUserId}),and(requester_id.eq.${otherUserId},recipient_id.eq.${userId})`)
    .limit(1);
  if (error) return failed("Sohbet kontrol edilemedi. Tekrar dene.");
  const rows = data as unknown as { id: string }[];
  return succeeded(rows.length > 0 ? rows[0].id : null);
}

/** İlk mesajı (mesaj isteğini) gönderir; yeni sohbetin kimliğini döndürür. */
export async function startMessageRequest(recipientId: string, text: string): Promise<ServiceResult<string>> {
  const { data, error } = await supabase.rpc("start_message_request", { p_recipient_id: recipientId, p_body: text });
  if (error) {
    if (error.message === "conversation_exists" || error.code === UNIQUE_VIOLATION) return failed("Bu kişiyle zaten bir sohbetin var.");
    if (error.message === WRITING_BANNED_ERROR) return failed(WRITING_BANNED_MESSAGE);
    if (error.message === "not_allowed") return failed("Bu kişiye mesaj gönderemezsin.");
    if (error.message === "first_message_too_long") return failed(`İlk mesaj en fazla ${FIRST_MESSAGE_MAX_LENGTH} karakter olabilir.`);
    return failed("Mesaj gönderilemedi. Tekrar dene.");
  }
  return succeeded(data as unknown as string);
}

export async function sendMessage(conversationId: string, text: string): Promise<ServiceResult<Message>> {
  const { data, error } = await supabase.from("messages").insert({ conversation_id: conversationId, body: text }).select(MESSAGE_COLUMNS).single();
  if (error) {
    if (error.message === WRITING_BANNED_ERROR) return failed(WRITING_BANNED_MESSAGE);
    return failed(error.code === INSUFFICIENT_PRIVILEGE ? "Bu sohbete şu an mesaj yazamazsın." : "Mesaj gönderilemedi. Tekrar dene.");
  }
  return succeeded(mapMessageRow(data as unknown as MessageRow));
}

/** Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function acceptMessageRequest(conversationId: string): Promise<string | null> {
  const { data, error } = await supabase
    .from("conversations")
    .update({ status: "accepted" })
    .eq("id", conversationId)
    .eq("status", "pending")
    .select("id");
  // Güvenlik kuralı izin vermezse hata değil, sıfır satır güncellenir.
  if (error || (data as unknown[]).length === 0) return "İstek kabul edilemedi. Tekrar dene.";
  return null;
}

export async function markConversationRead(conversationId: string): Promise<string | null> {
  const { error } = await supabase.rpc("mark_conversation_read", { p_conversation_id: conversationId });
  return error ? "Okundu işaretlenemedi." : null;
}

/** Sohbeti sadece kendi tarafımızda siler; karşı taraf mesajları görmeye devam eder. */
export async function clearConversation(conversationId: string): Promise<string | null> {
  const { error } = await supabase.rpc("clear_conversation", { p_conversation_id: conversationId });
  return error ? "Sohbet silinemedi. Tekrar dene." : null;
}
