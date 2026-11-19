import { ConversationList } from "./ConversationList";
import { ConversationScreen } from "./ConversationScreen";

type Props = {
  openConversationId: string | null; // doluysa o sohbet açılır, boşsa mesaj kutusu görünür
  onOpenConversation: (conversationId: string) => void;
  onCloseConversation: () => void;
  onUnreadChanged: () => void;
};

export function MessagesScreen({ openConversationId, onOpenConversation, onCloseConversation, onUnreadChanged }: Props) {
  if (openConversationId) {
    return <ConversationScreen key={openConversationId} conversationId={openConversationId} onBack={onCloseConversation} onUnreadChanged={onUnreadChanged} />;
  }
  return <ConversationList onOpenConversation={onOpenConversation} />;
}
