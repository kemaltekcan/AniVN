import { LoadStatusNotice } from "../../components/LoadStatusNotice";
import { splitConversations } from "../../domain/messages";
import type { ConversationSummary } from "../../domain/types";
import { useAppState } from "../../state/useAppState";
import { ConversationRow } from "./ConversationRow";
import { useConversationList } from "./useConversationList";

type Props = { onOpenConversation: (conversationId: string) => void };

// Mesaj kutusu: önce gelen mesaj istekleri, altında diğer sohbetler.
export function ConversationList({ onOpenConversation }: Props) {
  const { userId } = useAppState();
  const { status, conversations, reload } = useConversationList();
  const { requests, chats } = splitConversations(conversations, userId);

  const renderRow = (conversation: ConversationSummary) => (
    <ConversationRow key={conversation.id} conversation={conversation} userId={userId} onSelect={onOpenConversation} />
  );

  return (
    <>
      <h1>Mesajlar</h1>
      <LoadStatusNotice status={status} loadingMessage="Sohbetler yükleniyor…" failedMessage="Sohbetler yüklenemedi." onRetry={reload} />
      {status === "ready" && conversations.length === 0 && (
        <p className="muted">Henüz sohbet yok. Bir kişinin profilinden “Mesaj gönder”e dokunarak başlayabilirsin.</p>
      )}

      {requests.length > 0 && (
        <section>
          <h2 className="messages__section-title">Mesaj istekleri</h2>
          {requests.map(renderRow)}
        </section>
      )}
      {chats.length > 0 && (
        <section>
          {requests.length > 0 && <h2 className="messages__section-title">Sohbetler</h2>}
          {chats.map(renderRow)}
        </section>
      )}
    </>
  );
}
