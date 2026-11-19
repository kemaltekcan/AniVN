import { useEffect, useState } from "react";
import { toSearchTerm, worksNotInLibrary } from "../../domain/library";
import type { LibraryEntry, Work, WorkType } from "../../domain/types";
import { searchWorks } from "./libraryService";

const SEARCH_DELAY_MS = 300; // her tuşta değil, yazma durunca ara

type FinishedSearch = { key: string; works: Work[]; hasFailed: boolean };

export type WorkSearch = {
  works: Work[];
  isSearching: boolean;
  hasFailed: boolean;
  isCatalogEmpty: boolean; // bu tür için katalogda hiç eser yok
};

/** Katalogda arama yapar; listede zaten olan eserleri sonuçlardan çıkarır. */
export function useWorkSearch(type: WorkType, query: string, entries: LibraryEntry[]): WorkSearch {
  const term = toSearchTerm(query);
  const key = `${type}|${term}`;
  const [finished, setFinished] = useState<FinishedSearch | null>(null);

  useEffect(() => {
    let isCancelled = false;
    const timer = setTimeout(async () => {
      const result = await searchWorks(type, term);
      if (isCancelled) return;
      setFinished({ key, works: result.data ?? [], hasFailed: result.error !== null });
    }, SEARCH_DELAY_MS);
    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [type, term, key]);

  const fetchedWorks = finished?.works ?? [];
  return {
    works: worksNotInLibrary(fetchedWorks, entries), // en fazla 15 sonuç gelir (libraryService.SEARCH_FETCH_LIMIT); liste ekranda kaydırılır
    isSearching: finished?.key !== key,
    hasFailed: finished?.hasFailed ?? false,
    isCatalogEmpty: finished?.key === key && term === "" && fetchedWorks.length === 0 && !finished.hasFailed,
  };
}
