import { useState } from "react";
import { LoadStatusNotice } from "../../components/LoadStatusNotice";
import { Avatar } from "../../components/ui/Avatar";
import { ArrowLeftIcon } from "../../components/ui/icons";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { isIncomingRequest, isOutgoingRequest } from "../../domain/messages";
import { profileTitle } from "../../domain/profile";
import { useAppState } from "../../state/useAppState";
import { BlockButton } from "../blocks/BlockButton";
import { useProfileNavigation } from "../navigation/useProfileNavigation";
import { ReportButton } from "../reports/ReportButton";
import { MessageComposer } from "./MessageComposer";
import { MessageList } from "./MessageList";
import { useConversation } from "./useConversation";

type Props = {
  conversationId: string;
  onBack: () => void;
  onUnreadChanged: () => void; // okunmamış sayısı değişmiş olabilir
};

type PendingDialog = "decline" | "delete";

// Tek bir sohbet: mesajlar, yazma alanı; mesaj isteğiyse kabul / reddet.
export function ConversationScreen({ conversationId, onBack, onUnreadChanged }: Props) {
  const { userId } = useAppState();
  const { openProfile } = useProfileNavigation();
  const { status, conversation, messages, reload, send, accept, clear } = useConversation(conversationId, onUnreadChanged);
  const [openDialog, setOpenDialog] = useState<PendingDialog | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const backButton = <button type="button" className="back-button" onClick={onBack} aria-label="Geri"><ArrowLeftIcon /></button>;
  if (status !== "ready" || !conversation) {
    return (
      <section>
        {backButton}
        <LoadStatusNotice status={status} loadingMessage="Sohbet yükleniyor…" failedMessage="Sohbet yüklenemedi." onRetry={reload} />
      </section>
    );
  }

  const { otherPerson } = conversation;
  const title = profileTitle(otherPerson);
  const isRequestToMe = isIncomingRequest(conversation, userId);

  async function handleAccept() {
    if (isBusy) return;
    setIsBusy(true);
    setActionError(await accept());
    setIsBusy(false);
  }

  /** Kişiyi engelledikten sonra sohbet gizlenir; mesaj kutusuna dönülür. */
  function handleBlocked() {
    onUnreadChanged();
    onBack();
  }

  /** Reddetmek ve silmek aynı işlemdir: sohbet sadece kendi tarafımızda silinir. */
  async function handleClear() {
    setIsBusy(true);
    const clearError = await clear();
    setIsBusy(false);
    setOpenDialog(null);
    if (clearError) return setActionError(clearError);
    onUnreadChanged();
    onBack();
  }

  return (
    <section className="conversation-screen">
      <header className="conversation-header">
        <div className="conversation-header__who">
          {backButton}
          <button type="button" className="author-line__link" onClick={() => openProfile(otherPerson.id)}>
            <Avatar avatarUrl={otherPerson.avatarUrl} fallbackLetter={title.replace("@", "").slice(0, 1).toUpperCase()} className="author-line__avatar" />
            <strong>{title}</strong>
          </button>
        </div>
        <div className="conversation-header__actions">
          <ReportButton kind="conversation" targetId={conversation.id} ownerId={otherPerson.id} subject="Bu sohbeti" />
          <BlockButton person={otherPerson} onBlocked={handleBlocked} />
          {!isRequestToMe && <button type="button" className="btn btn--small" onClick={() => setOpenDialog("delete")}>Sohbeti sil</button>}
        </div>
      </header>

      <MessageList messages={messages} userId={userId} />

      {isRequestToMe && (
        <div className="card">
          <p>{title} sana mesaj isteği gönderdi. Kabul edersen birbirinize yazabilirsiniz.</p>
          <div className="dialog__actions">
            <button type="button" className="btn btn--danger" onClick={() => setOpenDialog("decline")} disabled={isBusy}>Reddet</button>
            <button type="button" className="btn btn--success" onClick={handleAccept} disabled={isBusy}>Kabul et</button>
          </div>
        </div>
      )}
      {isOutgoingRequest(conversation, userId) && (
        <p className="muted">İstek gönderildi. {title} kabul edene kadar yeni mesaj yazamazsın.</p>
      )}
      {conversation.status === "accepted" && <MessageComposer onSubmit={send} />}
      {actionError && <p role="alert" className="error">{actionError}</p>}

      {openDialog === "decline" && (
        <ConfirmDialog
          message="Mesaj isteğini reddetmek istediğinize emin misiniz?"
          detail="İstek sadece senin tarafında silinir."
          cancelLabel="Vazgeçtim"
          confirmLabel="Evet, reddet"
          onCancel={() => setOpenDialog(null)}
          onConfirm={handleClear}
        />
      )}
      {openDialog === "delete" && (
        <ConfirmDialog
          message="Sohbeti silmek istediğinize emin misiniz?"
          detail="Sohbet sadece senin tarafında silinir. Karşı taraf mesajları görmeye devam eder."
          cancelLabel="Vazgeçtim"
          confirmLabel="Evet, sil"
          onCancel={() => setOpenDialog(null)}
          onConfirm={handleClear}
        />
      )}
    </section>
  );
}
