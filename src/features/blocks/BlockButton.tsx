import { useState } from "react";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { BlockIcon } from "../../components/ui/icons";
import { profileTitle } from "../../domain/profile";
import type { PersonSummary } from "../../domain/types";
import { blockUser } from "./blocksService";

type Props = {
  person: PersonSummary;
  onBlocked: () => void; // engellendikten sonra çağrılır; profil artık görünmez olduğu için ekrandan çıkılır
};

// Engelle düğmesi (ortasından çizgi geçen daire); onay isteyip kişiyi engeller.
export function BlockButton({ person, onBlocked }: Props) {
  const [isConfirming, setIsConfirming] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm() {
    if (isBusy) return;
    setIsBusy(true);
    const blockError = await blockUser(person.id);
    setIsBusy(false);
    setIsConfirming(false);
    if (blockError) return setError(blockError);
    onBlocked();
  }

  return (
    <>
      <button type="button" className="icon-button" onClick={() => setIsConfirming(true)} aria-label="Engelle" title="Engelle"><BlockIcon /></button>
      {error && <p role="alert" className="error">{error}</p>}
      {isConfirming && (
        <ConfirmDialog
          message={`${profileTitle(person)} kişisini engellemek istediğinize emin misiniz?`}
          detail="Birbirinizin profilini, gönderilerini ve yorumlarını göremezsiniz. Takipleriniz kalkar ve mesajlaşamazsınız. Engellediklerim listesinden geri açabilirsin."
          cancelLabel="Vazgeçtim"
          confirmLabel="Evet, engelle"
          onCancel={() => setIsConfirming(false)}
          onConfirm={handleConfirm}
        />
      )}
    </>
  );
}
