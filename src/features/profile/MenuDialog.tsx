import { useState } from "react";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { ReportsMenuButton } from "../moderation/ReportsMenuButton";
import { LegalDialog } from "./LegalDialog";
import { CloseIcon } from "../../components/ui/icons";

type Props = { onOpenBlockedUsers: () => void; onOpenChangePassword: () => void; onOpenReports: () => void; onSignOut: () => void; onClose: () => void };

export function MenuDialog({ onOpenBlockedUsers, onOpenChangePassword, onOpenReports, onSignOut, onClose }: Props) {
  const [isLegalOpen, setIsLegalOpen] = useState(false);

  // Yasal bilgiler açıkken menü yerine o gösterilir; kapatınca menüye dönülür.
  if (isLegalOpen) return <LegalDialog onClose={() => setIsLegalOpen(false)} />;

  return (
    <ModalFrame label="Menü" onClose={onClose}>
      <div className="dialog__header">
        <strong>Menü</strong>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Kapat" autoFocus><CloseIcon /></button>
      </div>
      <button type="button" className="btn btn--wide" onClick={onOpenBlockedUsers}>Engellediklerim</button>
      <button type="button" className="btn btn--wide" onClick={onOpenChangePassword}>Şifreyi değiştir</button>
      <ReportsMenuButton onOpen={onOpenReports} />
      <button type="button" className="btn btn--wide" onClick={() => setIsLegalOpen(true)}>Yasal bilgiler</button>
      <button type="button" className="btn btn--wide" onClick={onSignOut}>Çıkış yap</button>
    </ModalFrame>
  );
}
