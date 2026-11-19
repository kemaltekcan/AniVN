import { PencilIcon } from "../../components/ui/icons";
import { WorkSummary } from "../../components/WorkSummary";
import type { LibraryEntry } from "../../domain/types";

type Props = {
  entries: LibraryEntry[]; // gösterilecek sırada
  emptyMessage: string;
  onEditReview?: (entryId: string) => void; // sadece kendi listemizde verilir
};

// Bir kişinin favori eserleri: kendi profilimizde de başkasının profilinde de aynı görünür.
export function FavoriteList({ entries, emptyMessage, onEditReview }: Props) {
  if (entries.length === 0) return <p className="muted">{emptyMessage}</p>;

  return (
    <>
      {entries.map((entry) => (
        <article key={entry.id} className="card panel-row">
          <WorkSummary work={entry.work} stars={entry.stars} isPinned={entry.pinned} />
          {onEditReview && <button type="button" className="icon-button" onClick={() => onEditReview(entry.id)} aria-label={`${entry.work.title} için inceleme yaz`}><PencilIcon /></button>}
        </article>
      ))}
    </>
  );
}
