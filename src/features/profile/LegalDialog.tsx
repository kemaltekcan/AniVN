import { useState } from "react";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { LEGAL_SECTIONS } from "../../domain/legal";
import { DeleteAccountDialog } from "./DeleteAccountDialog";
import { CloseIcon } from "../../components/ui/icons";

type Props = { onClose: () => void };

// Veri kaynakları, KVKK aydınlatma metni ve yasal bilgilendirmeler. Her bölüm açılıp kapanır.
export function LegalDialog({ onClose }: Props) {
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  // Silme onayı açıkken yasal bilgiler yerine o gösterilir; vazgeçince geri dönülür.
  if (isDeleteOpen) return <DeleteAccountDialog onCancel={() => setIsDeleteOpen(false)} />;

  return (
    <ModalFrame label="Yasal bilgiler" onClose={onClose}>
      <div className="dialog__header">
        <strong>Yasal bilgiler</strong>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Kapat" autoFocus><CloseIcon /></button>
      </div>
      <button type="button" className="btn btn--danger btn--wide" onClick={() => setIsDeleteOpen(true)}>Hesabı kalıcı olarak sil</button>
      <p className="muted">Unutulma hakkını kullanmak istersen: hesabın ve tüm içeriklerin silinir.</p>
      <div className="legal">
        {LEGAL_SECTIONS.map((section) => (
          <details key={section.id}>
            <summary>{section.title}</summary>
            {section.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </details>
        ))}
      </div>
    </ModalFrame>
  );
}
