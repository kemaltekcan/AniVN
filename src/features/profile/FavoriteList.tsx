import { useState } from "react";
import { FilterIcon, PencilIcon } from "../../components/ui/icons";
import { WorkSummary } from "../../components/WorkSummary";
import { FAVORITE_SORTS, FAVORITE_SORT_LABELS, WORK_TYPES, WORK_TYPE_LABELS, favoriteEntries } from "../../domain/library";
import type { FavoriteSort } from "../../domain/library";
import type { LibraryEntry, WorkType } from "../../domain/types";

type Props = {
  entries: LibraryEntry[]; // kişinin tüm listesi
  emptyMessage: string;
  onEditReview?: (entryId: string) => void; // sadece kendi listemizde verilir
};

// Bir kişinin favori eserleri: kendi profilimizde de başkasının profilinde de aynı görünür.
export function FavoriteList({ entries, emptyMessage, onEditReview }: Props) {
  const [type, setType] = useState<WorkType>("visual_novel");
  const [sort, setSort] = useState<FavoriteSort>("default");
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  if (entries.length === 0) return <p className="muted">{emptyMessage}</p>;

  const shownEntries = favoriteEntries(entries, type, sort);

  return (
    <>
      <div className="type-tabs">
        {WORK_TYPES.map((workType) => (
          <button key={workType} type="button" aria-pressed={workType === type} onClick={() => setType(workType)}>
            {WORK_TYPE_LABELS[workType]}
          </button>
        ))}
      </div>

      <button type="button" className={`btn btn--small ${sort !== "default" ? "btn--on" : ""}`} aria-expanded={isFilterOpen} onClick={() => setIsFilterOpen(!isFilterOpen)}>
        <FilterIcon size="1em" className="icon--inline" /> {sort === "default" ? "Filtrele" : FAVORITE_SORT_LABELS[sort]}
      </button>
      {isFilterOpen && (
        <div className="sort-options">
          {FAVORITE_SORTS.map((option) => (
            <button
              key={option}
              type="button"
              className={`btn btn--small ${option === sort ? "btn--on" : ""}`}
              aria-pressed={option === sort}
              onClick={() => {
                setSort(option);
                setIsFilterOpen(false);
              }}
            >
              {FAVORITE_SORT_LABELS[option]}
            </button>
          ))}
        </div>
      )}

      {shownEntries.length === 0 && <p className="muted">Bu türde henüz eser yok.</p>}
      {shownEntries.map((entry) => (
        <article key={entry.id} className="card panel-row">
          <WorkSummary work={entry.work} stars={entry.stars} isPinned={entry.pinned} />
          {onEditReview && <button type="button" className="icon-button" onClick={() => onEditReview(entry.id)} aria-label={`${entry.work.title} için inceleme yaz`}><PencilIcon /></button>}
        </article>
      ))}
    </>
  );
}
