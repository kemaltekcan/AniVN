import { useState } from "react";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { GENDERS, GENDER_INFO } from "../../domain/gender";
import type { Gender } from "../../domain/gender";
import { setMyGender } from "./profileService";

type Props = { onChosen: (gender: Gender) => void };

// Cinsiyeti henüz boş olan (eski) hesaplar için profilde görünen kart: bir kez seçilir, sonra değiştirilemez.
export function GenderPrompt({ onChosen }: Props) {
  const [pendingGender, setPendingGender] = useState<Gender | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function confirm(gender: Gender) {
    setPendingGender(null);
    setIsSaving(true);
    const saveError = await setMyGender(gender);
    setIsSaving(false);
    if (saveError) return setError(saveError);
    onChosen(gender);
  }

  return (
    <div className="card">
      <p className="dialog__message">Cinsiyetini seç</p>
      <p className="muted">Bir kez seçilir, sonradan değiştirilemez. Profilinde herkese görünür.</p>
      <div className="type-tabs">
        {GENDERS.map((option) => (
          <button key={option.value} type="button" className={`gender-button gender-button--${option.value}`} aria-label={option.label} title={option.label} onClick={() => setPendingGender(option.value)} disabled={isSaving}>
            <span className="gender-symbol">{option.symbol}</span>
          </button>
        ))}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      {pendingGender && (
        <ConfirmDialog
          message={`Cinsiyetini ${GENDER_INFO[pendingGender].symbol} ${GENDER_INFO[pendingGender].label} olarak kaydedelim mi?`}
          detail="Sonradan değiştirilemez ve profilinde herkese görünür."
          cancelLabel="Vazgeç"
          confirmLabel="Evet, kaydet"
          onCancel={() => setPendingGender(null)}
          onConfirm={() => confirm(pendingGender)}
        />
      )}
    </div>
  );
}
