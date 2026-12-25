import { WorkCover } from "../../components/ui/WorkCover";
import { SHOWCASE_SIZE } from "../../domain/showcase";
import type { LibraryEntry } from "../../domain/types";

type Props = {
  entries: LibraryEntry[];
  selectedIds: string[];
  onRemove: (entryId: string) => void;
};

// Seçilen eserlerin üstte duran yuvaları; dolu yuvaya dokununca seçim kalkar.
export function ShowcaseSlots({ entries, selectedIds, onRemove }: Props) {
  return (
    <div className="showcase-slots">
      {Array.from({ length: SHOWCASE_SIZE }, (_, index) => {
        const entry = entries.find((item) => item.id === selectedIds[index]);
        if (!entry) return <span key={index} className="showcase-slots__empty">{index + 1}</span>;
        return (
          <button key={entry.id} type="button" className="showcase-slots__item" onClick={() => onRemove(entry.id)} aria-label={`${entry.work.title} seçimini kaldır`}>
            <WorkCover title={entry.work.title} coverUrl={entry.work.coverUrl} />
            <span className="showcase-picker__order">{index + 1}</span>
          </button>
        );
      })}
    </div>
  );
}
