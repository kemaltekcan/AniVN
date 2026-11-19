import { useEffect, useState } from "react";
import { MIN_NICK_SEARCH_LENGTH, toNickSearchTerm } from "../../domain/people";
import type { PersonSummary } from "../../domain/types";
import { useAppState } from "../../state/useAppState";
import { searchPeopleByNick } from "./peopleService";

const SEARCH_DELAY_MS = 300; // her tuşta değil, yazma durunca ara

type FinishedSearch = { term: string; people: PersonSummary[]; hasFailed: boolean };

export type PeopleSearch = {
  isSearchable: boolean; // yeterince karakter yazıldı mı
  isSearching: boolean;
  hasFailed: boolean;
  people: PersonSummary[];
};

/** Nick ile kullanıcı arar; en az MIN_NICK_SEARCH_LENGTH karakter yazılınca çalışır. */
export function usePeopleSearch(query: string): PeopleSearch {
  const { userId } = useAppState();
  const term = toNickSearchTerm(query);
  const isSearchable = term.length >= MIN_NICK_SEARCH_LENGTH;
  const [finished, setFinished] = useState<FinishedSearch | null>(null);

  useEffect(() => {
    if (!isSearchable) return;
    let isCancelled = false;
    const timer = setTimeout(async () => {
      const result = await searchPeopleByNick(term, userId);
      if (isCancelled) return;
      setFinished({ term, people: result.data ?? [], hasFailed: result.error !== null });
    }, SEARCH_DELAY_MS);
    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [term, isSearchable, userId]);

  const current = isSearchable && finished?.term === term ? finished : null;
  return {
    isSearchable,
    isSearching: isSearchable && current === null,
    hasFailed: current?.hasFailed ?? false,
    people: current?.people ?? [],
  };
}
