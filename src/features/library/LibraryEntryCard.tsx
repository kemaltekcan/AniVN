import { SpoilerText } from "../../components/ui/SpoilerText";
import { WorkSummary } from "../../components/WorkSummary";
import { formatDate } from "../../domain/library";
import type { LibraryEntry } from "../../domain/types";
import { CloseIcon, PinIcon } from "../../components/ui/icons";

type Props = {
  entry: LibraryEntry;
  onTogglePin: () => void;
  onRequestRemove: () => void;
};

export function LibraryEntryCard({ entry, onTogglePin, onRequestRemove }: Props) {
  const hasDates = entry.startedOn !== "" || entry.finishedOn !== "";

  return (
    <article className="card">
      <div className="panel-row">
        <WorkSummary work={entry.work} stars={entry.stars} isPinned={entry.pinned} />
        <button type="button" className="icon-button" onClick={onRequestRemove} aria-label={`${entry.work.title} eserini listeden sil`}><CloseIcon /></button>
      </div>

      {entry.review && <SpoilerText text={entry.review} />}
      {hasDates && (
        <p className="muted entry__dates">
          {formatDate(entry.startedOn) || "?"} – {formatDate(entry.finishedOn) || "devam ediyor"}
        </p>
      )}
      <button type="button" className={`btn btn--small ${entry.pinned ? "btn--on" : ""}`} onClick={onTogglePin}>
        <PinIcon size="1em" className="icon--inline" /> {entry.pinned ? "Öne çıkarıldı" : "Öne çıkar"}
      </button>
    </article>
  );
}
