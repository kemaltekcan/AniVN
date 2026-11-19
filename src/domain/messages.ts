import { MAX_MESSAGE_LENGTH, containsLink } from "./rules";
import type { ConversationSummary, Message } from "./types";

/** Sohbette mesaj en fazla MAX_MESSAGE_LENGTH; ilk mesaj (mesaj isteği) için maxLength olarak FIRST_MESSAGE_MAX_LENGTH verilir. */
export function validateMessage(text: string, maxLength: number = MAX_MESSAGE_LENGTH): string | null {
  if (text === "") return "Bir şey yaz.";
  if (text.length > maxLength) return `Mesaj en fazla ${maxLength} karakter olabilir.`;
  if (containsLink(text)) return "Mesajlarda link paylaşılamaz.";
  return null;
}

type RequestState = Pick<ConversationSummary, "status" | "requesterId">;

/** Karşı tarafın bana gönderdiği, henüz kabul etmediğim mesaj isteği mi? */
export function isIncomingRequest(conversation: RequestState, userId: string): boolean {
  return conversation.status === "pending" && conversation.requesterId !== userId;
}

/** Benim gönderdiğim, karşı tarafın henüz kabul etmediği mesaj isteği mi? */
export function isOutgoingRequest(conversation: RequestState, userId: string): boolean {
  return conversation.status === "pending" && conversation.requesterId === userId;
}

/** Gelen istekleri diğer sohbetlerden ayırır; iki liste de gelen sıralamayı (en yeni üstte) korur. */
export function splitConversations(
  conversations: ConversationSummary[],
  userId: string,
): { requests: ConversationSummary[]; chats: ConversationSummary[] } {
  return {
    requests: conversations.filter((conversation) => isIncomingRequest(conversation, userId)),
    chats: conversations.filter((conversation) => !isIncomingRequest(conversation, userId)),
  };
}

/**
 * Ekrandaki mesajlarla sunucudan yeni gelenleri birleştirir (aynı mesaj iki kez görünmez), eskiden yeniye sıralar.
 * Mesaj gönderirken gelen yenileme, yeni mesajı ekrandan silmesin diye liste değiştirilmez, birleştirilir.
 */
export function mergeMessages(current: Message[], incoming: Message[]): Message[] {
  const messagesById = new Map<string, Message>();
  for (const message of [...current, ...incoming]) messagesById.set(message.id, message);
  return [...messagesById.values()].sort((a, b) => a.createdAt - b.createdAt || a.id.localeCompare(b.id));
}

/** Karşı tarafın gönderdiği en son mesajın zamanı; hiç yoksa 0. Okundu işaretini ne zaman göndereceğimizi buradan anlarız. */
export function latestIncomingTime(messages: Message[], userId: string): number {
  return messages.reduce((latest, message) => (message.senderId !== userId ? Math.max(latest, message.createdAt) : latest), 0);
}
