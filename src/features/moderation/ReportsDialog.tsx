import { useState } from "react";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { ReportGroupList } from "./ReportGroupList";
import { CloseIcon } from "../../components/ui/icons";

type Props = { onClose: () => void };

// Moderatörün şikayet takip paneli: bekleyenler ve çözülenler. Menüde sadece moderatörlere görünür.
export function ReportsDialog({ onClose }: Props) {
  const [isResolvedTab, setIsResolvedTab] = useState(false);

  return (
    <ModalFrame label="Şikayetler" onClose={onClose}>
      <div className="dialog__header">
        <strong>Şikayetler</strong>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Kapat" autoFocus><CloseIcon /></button>
      </div>
      <div className="type-tabs">
        <button type="button" aria-pressed={!isResolvedTab} onClick={() => setIsResolvedTab(false)}>Bekleyen</button>
        <button type="button" aria-pressed={isResolvedTab} onClick={() => setIsResolvedTab(true)}>Çözülen</button>
      </div>
      {/* key: sekme değişince liste sıfırdan yüklenir */}
      <div className="report-list">
        <ReportGroupList key={isResolvedTab ? "resolved" : "pending"} isResolved={isResolvedTab} />
      </div>
    </ModalFrame>
  );
}
