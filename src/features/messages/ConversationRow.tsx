import { Avatar } from "../../components/ui/Avatar";
import { excerpt, formatTimestamp, formatUnreadCount } from "../../domain/format";
import { isOutgoingRequest } from "../../domain/messages";
import { profileTitle } from "../../domain/profile";
import type { ConversationSummary } from "../../domain/types";

const PREVIEW_LENGTH = 60;

type Props = {
  conversation: ConversationSummary;
  userId: string;
  onSelect: (conversationId: string) => void;
};

// Mesaj kutusundaki sohbet satırı: kişi, son mesajın önizlemesi, zamanı ve okunmamış sayısı.
export function ConversationRow({ conversation, userId, onSelect }: Props) {
  const { otherPerson, lastMessage, unreadCount } = conversation;
  const title = profileTitle(otherPerson);
  const ownMessagePrefix = lastMessage.senderId === userId ? "Sen: " : "";

  return (
    <button type="button" className="conversation-row" onClick={() => onSelect(conversation.id)}>
      <Avatar avatarUrl={otherPerson.avatarUrl} fallbackLetter={title.replace("@", "").slice(0, 1).toUpperCase()} className="author-line__avatar" />
      <div className="conversation-row__text">
        <div className="conversation-row__top">
          <strong>{title}</strong>
          <span className="muted">{formatTimestamp(lastMessage.createdAt)}</span>
        </div>
        <div className="conversation-row__preview muted">{ownMessagePrefix}{excerpt(lastMessage.text, PREVIEW_LENGTH)}</div>
        {isOutgoingRequest(conversation, userId) && <div className="muted">İstek gönderildi, yanıt bekleniyor.</div>}
      </div>
      {unreadCount > 0 && <span className="unread-badge" aria-label={`${unreadCount} okunmamış mesaj`}>{formatUnreadCount(unreadCount)}</span>}
    </button>
  );
}
