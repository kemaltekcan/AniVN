import { useState } from "react";
import { FilterIcon } from "../../components/ui/icons";
import { FAVORITE_SORTS, FAVORITE_SORT_LABELS, WORK_TYPES, WORK_TYPE_LABELS, favoriteEntries } from "../../domain/library";
import type { FavoriteSort } from "../../domain/library";
import type { LibraryEntry, WorkType } from "../../domain/types";
import { FavoriteTile } from "./FavoriteTile";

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
      <div className="favorite-grid">
        {shownEntries.map((entry) => (
          <FavoriteTile key={entry.id} entry={entry} onOpen={onEditReview && (() => onEditReview(entry.id))} />
        ))}
      </div>
    </>
  );
}
