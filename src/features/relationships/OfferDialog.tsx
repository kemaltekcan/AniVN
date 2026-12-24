import { useState } from "react";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { RELATIONSHIP_KINDS, RELATIONSHIP_LABELS } from "../../domain/relationships";
import type { RelationshipKind } from "../../domain/relationships";
import { profileTitle } from "../../domain/profile";
import type { PersonSummary } from "../../domain/types";
import { sendOffer } from "./relationshipsService";
import { CloseIcon } from "../../components/ui/icons";

type Props = {
  person: PersonSummary;
  onSent: () => void;
  onClose: () => void;
};

// "İstek gönder" düğmesine basınca açılır: ilişki türü seçilir, seçilen tür hemen istek olarak gönderilir.
export function OfferDialog({ person, onSent, onClose }: Props) {
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleChoose(kind: RelationshipKind) {
    if (isSending) return;
    setIsSending(true);
    setError(null);
    const sendError = await sendOffer(person.id, kind);
    setIsSending(false);
    if (sendError) return setError(sendError);
    onSent();
  }

  return (
    <ModalFrame label="İlişki isteği" onClose={onClose}>
      <div className="dialog__header">
        <strong>İlişki türü seç</strong>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Kapat" autoFocus><CloseIcon /></button>
      </div>
      <p className="muted">{profileTitle(person)} kişisine hangi ilişki için istek göndermek istiyorsun?</p>
      {RELATIONSHIP_KINDS.map((kind) => (
        <button key={kind} type="button" className="btn btn--wide" onClick={() => handleChoose(kind)} disabled={isSending}>
          {RELATIONSHIP_LABELS[kind]}
        </button>
      ))}
      {error && <p role="alert" className="error">{error}</p>}
    </ModalFrame>
  );
}
