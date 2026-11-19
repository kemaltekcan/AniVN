import { useEffect, useState } from "react";
import type { SuggestedPerson, SuggestedWork } from "../../domain/suggestions";
import type { LoadStatus } from "../../lib/loadStatus";
import { fetchSuggestedPeople, fetchSuggestedWorks } from "./suggestionsService";

type SuggestionsData = { status: LoadStatus; people: SuggestedPerson[]; works: SuggestedWork[] };

export type Suggestions = SuggestionsData & {
  reload: () => void;
  /** Takip edilen kişiyi listeden kaldırır. */
  removePerson: (personId: string) => void;
};

/** Öneriler sayfasının verisi: önerilen eserler ve kişiler. */
export function useSuggestions(): Suggestions {
  const [data, setData] = useState<SuggestionsData>({ status: "loading", people: [], works: [] });
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    Promise.all([fetchSuggestedPeople(), fetchSuggestedWorks()]).then(([people, works]) => {
      if (isCancelled) return;
      if (people.error !== null || works.error !== null) return setData((current) => ({ ...current, status: "failed" }));
      setData({ status: "ready", people: people.data, works: works.data });
    });
    return () => { isCancelled = true; };
  }, [loadAttempt]);

  function reload() {
    setData((current) => ({ ...current, status: "loading" }));
    setLoadAttempt(loadAttempt + 1);
  }

  function removePerson(personId: string) {
    setData((current) => ({ ...current, people: current.people.filter((suggested) => suggested.person.id !== personId) }));
  }

  return { ...data, reload, removePerson };
}
