import { useState } from "react";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { REPORT_REASONS, validateReport } from "../../domain/reports";
import { MAX_REPORT_DETAILS_LENGTH } from "../../domain/rules";
import type { ReportReason, ReportTargetKind } from "../../domain/types";
import { reportContent } from "./reportsService";
import { CloseIcon } from "../../components/ui/icons";

type Props = {
  kind: ReportTargetKind;
  targetId: string;
  subject: string; // örn. "Bu gönderiyi"
  onClose: () => void;
};

type Stage = "form" | "confirm" | "sent";

// Şikayet akışı: sebep seç (+ isteğe bağlı açıklama), onayla, gönder.
export function ReportDialog({ kind, targetId, subject, onClose }: Props) {
  const [stage, setStage] = useState<Stage>("form");
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  function handleContinue() {
    const validationError = validateReport(reason, details.trim());
    if (validationError) return setError(validationError);
    setError(null);
    setStage("confirm");
  }

  async function handleSend() {
    if (isSending || reason === null) return;
    setIsSending(true);
    const sendError = await reportContent(kind, targetId, reason, details.trim());
    setIsSending(false);
    if (sendError) {
      setError(sendError);
      return setStage("form");
    }
    setStage("sent");
  }

  if (stage === "confirm") {
    return (
      <ConfirmDialog
        message="Şikayet etmek istediğinize emin misiniz?"
        detail="Şikayet incelenmek üzere kaydedilir."
        cancelLabel="Vazgeçtim"
        confirmLabel="Evet, şikayet et"
        onCancel={() => setStage("form")}
        onConfirm={handleSend}
      />
    );
  }

  if (stage === "sent") {
    return (
      <ModalFrame label="Şikayet alındı" onClose={onClose}>
        <p className="dialog__message">Şikayetin alındı. Teşekkürler.</p>
        <button type="button" className="btn btn--wide" onClick={onClose} autoFocus>Kapat</button>
      </ModalFrame>
    );
  }

  return (
    <ModalFrame label="Şikayet et" onClose={onClose}>
      <div className="dialog__header">
        <strong>Şikayet et</strong>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Kapat"><CloseIcon /></button>
      </div>
      <p className="muted">{subject} neden şikayet ediyorsun?</p>
      <div className="report-reasons" role="radiogroup" aria-label="Şikayet sebebi">
        {REPORT_REASONS.map((option) => (
          <label key={option.id} className="report-reason">
            <input type="radio" name="report-reason" checked={reason === option.id} onChange={() => setReason(option.id)} />
            {option.label}
          </label>
        ))}
      </div>
      <textarea value={details} maxLength={MAX_REPORT_DETAILS_LENGTH} onChange={(e) => setDetails(e.target.value)} placeholder="İstersen kısaca açıkla" aria-label="Açıklama (isteğe bağlı)" />
      {error && <p role="alert" className="error">{error}</p>}
      <div className="composer__actions">
        <span className="muted">{details.length}/{MAX_REPORT_DETAILS_LENGTH}</span>
        <button type="button" className="btn btn--primary" onClick={handleContinue}>Devam</button>
      </div>
    </ModalFrame>
  );
}
