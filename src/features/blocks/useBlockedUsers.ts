import { useEffect, useState } from "react";
import type { PersonSummary } from "../../domain/types";
import type { LoadStatus } from "../../lib/loadStatus";
import { fetchBlockedUsers, unblockUser } from "./blocksService";

type BlockedUsersState = { status: LoadStatus; people: PersonSummary[] };

export type BlockedUsers = BlockedUsersState & {
  reload: () => void; // yükleme başarısız olursa tekrar dener
  /** Engeli kaldırır ve kişiyi listeden çıkarır. Hata varsa Türkçe mesajı, yoksa null döndürür. */
  unblock: (person: PersonSummary) => Promise<string | null>;
};

/** Engellediğim kişilerin listesi. */
export function useBlockedUsers(): BlockedUsers {
  const [state, setState] = useState<BlockedUsersState>({ status: "loading", people: [] });
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    fetchBlockedUsers().then((result) => {
      if (isCancelled) return;
      if (result.error !== null) return setState((current) => ({ ...current, status: "failed" }));
      setState({ status: "ready", people: result.data });
    });
    return () => { isCancelled = true; };
  }, [loadAttempt]);

  async function unblock(person: PersonSummary) {
    const unblockError = await unblockUser(person.id);
    if (unblockError) return unblockError;
    setState((current) => ({ ...current, people: current.people.filter((other) => other.id !== person.id) }));
    return null;
  }

  function reload() {
    setState((current) => ({ ...current, status: "loading" }));
    setLoadAttempt(loadAttempt + 1);
  }

  return { ...state, reload, unblock };
}
