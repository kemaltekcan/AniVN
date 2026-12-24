import { useState } from "react";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { WorkCover } from "../../components/ui/WorkCover";
import { WORK_TYPES, WORK_TYPE_LABELS, describeWork } from "../../domain/library";
import type { LibraryEntry, Work, WorkType } from "../../domain/types";
import { useWorkSearch } from "../library/useWorkSearch";
import { CloseIcon } from "../../components/ui/icons";

type Props = {
  onSelect: (work: Work) => void;
  onClose: () => void;
};

// Listeden bağımsız çalışır: katalogdaki her eser seçilebilir (listede olması gerekmez).
const NO_ENTRIES: LibraryEntry[] = [];

/** Katalogdan bir eser seçtiren pencere: gönderiye eser eklerken ve Keşfet'te esere göre süzerken kullanılır. */
export function WorkPickerDialog({ onSelect, onClose }: Props) {
  const [type, setType] = useState<WorkType>("visual_novel");
  const [query, setQuery] = useState("");
  const search = useWorkSearch(type, query, NO_ENTRIES);

  return (
    <ModalFrame label="Eser seç" onClose={onClose}>
      <div className="panel-row">
        <strong>Eser seç</strong>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Kapat" autoFocus><CloseIcon /></button>
      </div>

      <div className="type-tabs">
        {WORK_TYPES.map((workType) => (
          <button key={workType} type="button" aria-pressed={workType === type} onClick={() => setType(workType)}>
            {WORK_TYPE_LABELS[workType]}
          </button>
        ))}
      </div>

      <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Katalogda ara" aria-label="Katalogda eser ara" autoComplete="off" />
      {search.hasFailed && <p role="alert" className="error">Katalog aranamadı. Tekrar dene.</p>}
      {search.isCatalogEmpty && <p className="muted">Bu tür için katalog henüz hazır değil.</p>}
      {!search.isCatalogEmpty && !search.hasFailed && search.isSearching && search.works.length === 0 && <p className="muted">Aranıyor…</p>}
      {!search.isCatalogEmpty && !search.hasFailed && !search.isSearching && search.works.length === 0 && <p className="muted">Katalogda bulunamadı.</p>}
      <div className="search-results">
        {search.works.map((work) => (
          <button key={work.id} type="button" className="search-result" onClick={() => onSelect(work)}>
            <WorkCover title={work.title} coverUrl={work.coverUrl} />
            <span><strong>{work.title}</strong> {describeWork(work) && <span className="muted">{describeWork(work)}</span>}</span>
          </button>
        ))}
      </div>
    </ModalFrame>
  );
}
