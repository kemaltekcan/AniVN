import { ModalFrame } from "../../components/ui/ModalFrame";
import { LEGAL_SECTIONS } from "../../domain/legal";
import { CloseIcon } from "../../components/ui/icons";

type Props = { onClose: () => void };

const KVKK_SECTION = LEGAL_SECTIONS.find((section) => section.id === "kvkk");

// Kayıt sırasında (henüz giriş yapılmamışken) gösterilen KVKK aydınlatma metni; hesap silme gibi giriş gerektiren işlemler burada yok.
export function KvkkNoticeDialog({ onClose }: Props) {
  if (!KVKK_SECTION) return null;
  return (
    <ModalFrame label={KVKK_SECTION.title} onClose={onClose}>
      <div className="dialog__header">
        <strong>{KVKK_SECTION.title}</strong>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Kapat" autoFocus><CloseIcon /></button>
      </div>
      <div className="legal">
        {KVKK_SECTION.paragraphs.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
      </div>
    </ModalFrame>
  );
}
