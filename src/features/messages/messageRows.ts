import type { Conversation, ConversationStatus, ConversationSummary, Message } from "../../domain/types";
import { PERSON_COLUMNS, mapPersonRow, unknownPerson } from "../profile/personRows";
import type { PersonRow } from "../profile/personRows";

// Veritabanından gelen satırlar ve sorgu parçaları.

export type MessageRow = {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
};

export const MESSAGE_COLUMNS = "id, sender_id, body, created_at";

export function mapMessageRow(row: MessageRow): Message {
  return { id: row.id, senderId: row.sender_id, text: row.body, createdAt: Date.parse(row.created_at) };
}

/** my_conversations() fonksiyonunun döndürdüğü satır. */
export type ConversationSummaryRow = {
  conversation_id: string;
  status: ConversationStatus;
  requester_id: string;
  other_user_id: string;
  other_nick: string;
  other_display_name: string | null;
  other_avatar_path: string | null;
  last_message_body: string;
  last_message_at: string;
  last_message_sender_id: string;
  unread_count: number;
};

export function mapConversationSummaryRow(row: ConversationSummaryRow): ConversationSummary {
  return {
    id: row.conversation_id,
    status: row.status,
    requesterId: row.requester_id,
    otherPerson: mapPersonRow({
      id: row.other_user_id,
      nick: row.other_nick,
      display_name: row.other_display_name,
      avatar_path: row.other_avatar_path,
    }),
    lastMessage: { senderId: row.last_message_sender_id, text: row.last_message_body, createdAt: Date.parse(row.last_message_at) },
    unreadCount: row.unread_count,
  };
}

/** Tek bir sohbet ve iki tarafının kısa bilgisi. */
export type ConversationRow = {
  id: string;
  status: ConversationStatus;
  requester_id: string;
  recipient_id: string;
  requester: PersonRow | null;
  recipient: PersonRow | null;
};

export const CONVERSATION_COLUMNS =
  `id, status, requester_id, recipient_id, requester:profiles!requester_id(${PERSON_COLUMNS}), recipient:profiles!recipient_id(${PERSON_COLUMNS})`;

/** userId: sohbeti açan kişi; karşı taraf diğeridir. */
export function mapConversationRow(row: ConversationRow, userId: string): Conversation {
  const isRequester = row.requester_id === userId;
  const otherRow = isRequester ? row.recipient : row.requester;
  const otherId = isRequester ? row.recipient_id : row.requester_id;
  return {
    id: row.id,
    status: row.status,
    requesterId: row.requester_id,
    otherPerson: otherRow ? mapPersonRow(otherRow) : unknownPerson(otherId),
  };
}
