import { useState } from "react";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { WorkCover } from "../../components/ui/WorkCover";
import { SHOWCASE_SIZE, toggleShowcaseSelection } from "../../domain/showcase";
import type { LibraryEntry } from "../../domain/types";

type Props = {
  entries: LibraryEntry[];
  onSave: (entryIds: string[]) => Promise<string | null>;
  onClose: () => void;
};

// Vitrine girecek eserleri listeden seçme penceresi; dokunma sırası vitrindeki sıradır.
export function ShowcaseDialog({ entries, onSave, onClose }: Props) {
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    entries
      .filter((entry) => entry.showcaseSlot !== null)
      .sort((a, b) => Number(a.showcaseSlot) - Number(b.showcaseSlot))
      .map((entry) => entry.id),
  );
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function handleSave() {
    setIsBusy(true);
    const saveError = await onSave(selectedIds);
    if (!saveError) return onClose();
    setError(saveError);
    setIsBusy(false);
  }

  return (
    <ModalFrame label="Vitrini düzenle" onClose={onClose}>
      <strong>Vitrini düzenle</strong>
      <p className="muted">En fazla {SHOWCASE_SIZE} eser seç. Hiç seçmezsen ilk eklediklerin görünür.</p>
      <div className="showcase-picker">
        {entries.map((entry) => {
          const order = selectedIds.indexOf(entry.id) + 1;
          return (
            <button key={entry.id} type="button" className="showcase-picker__item" aria-pressed={order > 0} onClick={() => setSelectedIds(toggleShowcaseSelection(selectedIds, entry.id))}>
              <WorkCover title={entry.work.title} coverUrl={entry.work.coverUrl} />
              <span className="showcase__title">{entry.work.title}</span>
              {order > 0 && <span className="showcase-picker__order">{order}</span>}
            </button>
          );
        })}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="dialog__actions">
        <button type="button" className="btn btn--danger" onClick={onClose}>Vazgeç</button>
        <button type="button" className="btn btn--success" onClick={handleSave} disabled={isBusy}>Kaydet</button>
      </div>
    </ModalFrame>
  );
}
