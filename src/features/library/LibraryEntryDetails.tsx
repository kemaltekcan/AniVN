import { PinIcon } from "../../components/ui/icons";
import { formatDate } from "../../domain/library";
import type { LibraryEntry } from "../../domain/types";

type Props = {
  entry: LibraryEntry;
  error: string | null;
  onTogglePin: () => void;
  onRequestRemove: () => void;
};

// Düzenleme penceresinin Listem'e özel bölümü: tarihler, öne çıkar ve sil.
export function LibraryEntryDetails({ entry, error, onTogglePin, onRequestRemove }: Props) {
  const hasDates = entry.startedOn !== "" || entry.finishedOn !== "";

  return (
    <>
      {hasDates && (
        <p className="muted entry__dates">
          {formatDate(entry.startedOn) || "?"} – {formatDate(entry.finishedOn) || "devam ediyor"}
        </p>
      )}
      <div className="entry__actions">
        <button type="button" className={`btn btn--small ${entry.pinned ? "btn--on" : ""}`} onClick={onTogglePin}>
          <PinIcon size="1em" className="icon--inline" /> {entry.pinned ? "Öne çıkarıldı" : "Öne çıkar"}
        </button>
        <button type="button" className="btn btn--small" onClick={onRequestRemove}>Listeden sil</button>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
    </>
  );
}
