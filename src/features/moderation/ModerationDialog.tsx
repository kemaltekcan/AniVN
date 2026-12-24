import { useEffect, useState } from "react";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { NO_CHOICES, hasAnyChoice, summarizeChoices, validateModerationReason } from "../../domain/moderation";
import type { ModerationChoices, ModerationKind, UserModerationStatus } from "../../domain/moderation";
import { MAX_MODERATION_REASON_LENGTH } from "../../domain/rules";
import { ModerationChoicesForm } from "./ModerationChoicesForm";
import { fetchUserModerationStatus, moderateContent, moderateUser } from "./moderationService";
import { useModeration } from "./useModeration";
import { CloseIcon } from "../../components/ui/icons";

type Props = {
  kind: ModerationKind;
  targetId: string;
  ownerId: string; // içeriğin sahibi (kişi moderasyonunda kişinin kendisi)
  subject: string; // örn. "Bu gönderiye"
  onClose: () => void;
  onApplied?: () => void; // işlem uygulandıktan sonra pencere kapanırken (örn. profili yenilemek için)
};

type Stage = "form" | "confirm" | "done";

// Moderasyon akışı: işlemleri seç, sebep yaz, onayla. Yetki ve her kural ayrıca sunucuda doğrulanır.
export function ModerationDialog({ kind, targetId, ownerId, subject, onClose, onApplied }: Props) {
  const { hideContent } = useModeration();
  const [status, setStatus] = useState<UserModerationStatus | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("form");
  const [choices, setChoices] = useState<ModerationChoices>(NO_CHOICES);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    let isCancelled = false;
    fetchUserModerationStatus(ownerId).then((result) => {
      if (isCancelled) return;
      if (result.error !== null) return setStatusError(result.error);
      setStatus(result.data);
    });
    return () => { isCancelled = true; };
  }, [ownerId]);

  function handleContinue() {
    if (!hasAnyChoice(choices)) return setError("En az bir işlem seç.");
    const reasonError = validateModerationReason(reason.trim());
    if (reasonError) return setError(reasonError);
    setError(null);
    setStage("confirm");
  }

  async function handleApply() {
    if (isSending) return;
    setIsSending(true);
    const banDuration = choices.banEnabled ? choices.banDuration : null;
    const applyError = kind === "user"
      ? await moderateUser({ userId: ownerId, clearBio: choices.clearBio, clearAvatar: choices.clearAvatar, banDuration, liftBan: choices.liftBan, reason: reason.trim() })
      : await moderateContent({ kind, targetId, deleteContent: choices.deleteContent, banDuration, reason: reason.trim() });
    setIsSending(false);
    if (applyError) {
      setError(applyError);
      return setStage("form");
    }
    setStage("done");
  }

  // İçerik, "işlem uygulandı" penceresi kapanınca gizlenir (içerikle birlikte pencere de kaybolacağı için).
  function handleFinish() {
    onClose();
    if (kind !== "user" && choices.deleteContent) hideContent(kind, targetId);
    onApplied?.();
  }

  if (statusError || (status && status.isModerator)) {
    return (
      <ModalFrame label="Moderasyon" onClose={onClose}>
        <p className="dialog__message">{statusError ?? "Bu kişi moderatör; ona işlem uygulanamaz."}</p>
        <button type="button" className="btn btn--wide" onClick={onClose} autoFocus>Kapat</button>
      </ModalFrame>
    );
  }

  if (!status) {
    return <ModalFrame label="Moderasyon" onClose={onClose}><p className="muted">Yükleniyor…</p></ModalFrame>;
  }

  if (stage === "confirm") {
    return (
      <ConfirmDialog
        message="Bu işlemleri uygulamak istediğinize emin misiniz?"
        detail={`${summarizeChoices(kind, choices).join(" · ")}. Sebep: ${reason.trim()}`}
        cancelLabel="Vazgeçtim"
        confirmLabel="Evet, uygula"
        onCancel={() => setStage("form")}
        onConfirm={handleApply}
      />
    );
  }

  if (stage === "done") {
    return (
      <ModalFrame label="İşlem uygulandı" onClose={handleFinish}>
        <p className="dialog__message">İşlem uygulandı ve kayda geçti.</p>
        <button type="button" className="btn btn--wide" onClick={handleFinish} autoFocus>Kapat</button>
      </ModalFrame>
    );
  }

  return (
    <ModalFrame label="Moderasyon" onClose={onClose}>
      <div className="dialog__header">
        <strong>Moderasyon</strong>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Kapat"><CloseIcon /></button>
      </div>
      <p className="muted">{subject} ne yapmak istiyorsun?</p>
      <ModerationChoicesForm kind={kind} choices={choices} currentBan={status.ban} onChange={setChoices} />
      <textarea
        value={reason}
        maxLength={MAX_MODERATION_REASON_LENGTH}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Sebep (zorunlu)"
        aria-label="Sebep"
      />
      <p className="muted">Sebep moderasyon kaydına yazılır{choices.banEnabled ? " ve yasak sebebi olarak kişiye gösterilir" : ""}.</p>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="composer__actions">
        <span className="muted">{reason.length}/{MAX_MODERATION_REASON_LENGTH}</span>
        <button type="button" className="btn btn--primary" onClick={handleContinue}>Devam</button>
      </div>
    </ModalFrame>
  );
}
