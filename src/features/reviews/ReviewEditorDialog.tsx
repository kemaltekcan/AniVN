import { useState } from "react";
import type { ReactNode } from "react";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { StarRating } from "../../components/ui/StarRating";
import { WorkSummary } from "../../components/WorkSummary";
import { MAX_REVIEW_LENGTH, containsLink } from "../../domain/rules";
import type { LibraryEntry } from "../../domain/types";

type Props = {
  entry: LibraryEntry;
  onSave: (review: string, stars: number) => Promise<string | null>; // hata mesajı ya da null
  onCancel: () => void;
  children?: ReactNode; // Listem: öne çıkar, sil ve tarihler
};

export function ReviewEditorDialog({ entry, onSave, onCancel, children }: Props) {
  const [text, setText] = useState(entry.review);
  const [stars, setStars] = useState(entry.stars);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSave() {
    const trimmedText = text.trim();
    if (containsLink(trimmedText)) return setError("İncelemede link paylaşılamaz.");

    // Hiçbir şey değişmediyse sunucuya gitmeden kapat (zaman da yenilenmez).
    if (trimmedText === entry.review && stars === entry.stars) return onCancel();

    setIsSaving(true);
    const saveError = await onSave(trimmedText, stars);
    // Başarılıysa pencere kapanır; sadece hatada burada kalırız.
    if (saveError) {
      setError(saveError);
      setIsSaving(false);
    }
  }

  return (
    <ModalFrame label={`${entry.work.title} incelemesi`} onClose={onCancel}>
      <WorkSummary work={entry.work} stars={stars} isPinned={entry.pinned} />
      <StarRating value={stars} onChange={setStars} />
      <textarea value={text} maxLength={MAX_REVIEW_LENGTH} onChange={(e) => setText(e.target.value)} placeholder="İncelemeni yaz" aria-label="İnceleme metni" autoFocus={!children} />
      <p className="muted">Yazdığın inceleme profilinde ve Keşfet’te paylaşılır. İncelemeyi ya da puanı değiştirirsen Keşfet’te yeniden en üste çıkar. En fazla {MAX_REVIEW_LENGTH} karakter.</p>
      {error && <p role="alert" className="error">{error}</p>}
      {children}
      <div className="dialog__actions">
        <button type="button" className="btn" onClick={onCancel}>Vazgeç</button>
        <button type="button" className="btn btn--primary" onClick={handleSave} disabled={isSaving}>{isSaving ? "Kaydediliyor…" : "Kaydet"}</button>
      </div>
    </ModalFrame>
  );
}
