import { useState } from "react";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { ACCOUNT_DELETION_CONFIRM_WORD, ACCOUNT_DELETION_GRACE_DAYS, isDeletionConfirmed } from "../../domain/accountDeletion";
import { requestAccountDeletion } from "../auth/authService";

type Props = { onCancel: () => void };

// Hesabı kalıcı silme onayı: "ONAY" yazılınca düğme açılır. Onaylanınca oturum kapanır; süre dolunca hesap silinir.
export function DeleteAccountDialog({ onCancel }: Props) {
  const [typedText, setTypedText] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleDelete() {
    if (isBusy || !isDeletionConfirmed(typedText)) return;
    setIsBusy(true);
    setError(null);
    const deletionError = await requestAccountDeletion();
    // Başarılıysa oturum kapandığı için bu pencere kendiliğinden kapanır.
    if (deletionError) {
      setIsBusy(false);
      setError(deletionError);
    }
  }

  return (
    <ModalFrame label="Hesabı kalıcı olarak sil" onClose={onCancel}>
      <p className="dialog__message">Hesabını kalıcı olarak silmek istediğinden emin misin?</p>
      <p className="muted">Hesabın, listen, gönderilerin, yorumların, mesajların ve profil fotoğrafın dahil tüm içeriklerin silinir. Bu işlem geri alınamaz.</p>
      <p className="muted">Onaylayınca oturumun kapatılır. {ACCOUNT_DELETION_GRACE_DAYS} gün içinde tekrar giriş yaparsan silme iptal edilir. Giriş yapmazsan hesabın {ACCOUNT_DELETION_GRACE_DAYS} gün sonunda otomatik olarak kalıcı silinir.</p>

      <label htmlFor="delete-account-confirm">Onaylamak için {ACCOUNT_DELETION_CONFIRM_WORD} yaz</label>
      <input id="delete-account-confirm" value={typedText} onChange={(e) => setTypedText(e.target.value)} autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} />
      {error && <p role="alert" className="error">{error}</p>}

      <div className="dialog__actions">
        <button type="button" className="btn" onClick={onCancel} disabled={isBusy} autoFocus>Vazgeç</button>
        <button type="button" className="btn btn--danger" onClick={handleDelete} disabled={isBusy || !isDeletionConfirmed(typedText)}>
          {isBusy ? "Siliniyor…" : "Hesabı sil"}
        </button>
      </div>
    </ModalFrame>
  );
}
