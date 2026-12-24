import { useState } from "react";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { validateMessage } from "../../domain/messages";
import { profileTitle } from "../../domain/profile";
import { FIRST_MESSAGE_MAX_LENGTH } from "../../domain/rules";
import type { PersonSummary } from "../../domain/types";
import { startMessageRequest } from "./messagesService";
import { CloseIcon } from "../../components/ui/icons";

type Props = {
  recipient: PersonSummary;
  onClose: () => void;
  onStarted: (conversationId: string) => void; // mesaj isteği gönderilince, yeni sohbetin kimliğiyle çağrılır
};

// İki kişi arasındaki ilk mesaj: bir mesaj isteği olarak gider.
export function NewMessageDialog({ recipient, onClose, onStarted }: Props) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const title = profileTitle(recipient);

  async function handleSubmit() {
    if (isSending) return;
    const trimmedText = text.trim();
    const validationError = validateMessage(trimmedText, FIRST_MESSAGE_MAX_LENGTH);
    if (validationError) return setError(validationError);

    setIsSending(true);
    const result = await startMessageRequest(recipient.id, trimmedText);
    setIsSending(false);
    if (result.error !== null) return setError(result.error);
    onStarted(result.data);
  }

  return (
    <ModalFrame label="Mesaj isteği gönder" onClose={onClose}>
      <div className="dialog__header">
        <strong>{title} kişisine mesaj</strong>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Kapat"><CloseIcon /></button>
      </div>
      <p className="muted">İlk mesajın bir mesaj isteği olarak gider. {title} kabul edene kadar yeni mesaj yazamazsın. İlk mesaj en fazla {FIRST_MESSAGE_MAX_LENGTH} karakter olabilir, kısa bir selam yeterli.</p>
      <textarea value={text} maxLength={FIRST_MESSAGE_MAX_LENGTH} onChange={(e) => setText(e.target.value)} placeholder="Mesaj yaz" aria-label="İlk mesaj" autoFocus />
      {error && <p role="alert" className="error">{error}</p>}
      <div className="composer__actions">
        <span className="muted">{text.length}/{FIRST_MESSAGE_MAX_LENGTH}</span>
        <button type="button" className="btn btn--primary" onClick={handleSubmit} disabled={isSending}>{isSending ? "Gönderiliyor…" : "İsteği gönder"}</button>
      </div>
    </ModalFrame>
  );
}
