import { useEffect, useState } from "react";
import type { Relationship } from "../../domain/relationships";
import type { LoadStatus } from "../../lib/loadStatus";
import { usePolling } from "../../lib/usePolling";
import { fetchRelationships } from "./relationshipsService";

const REFRESH_INTERVAL_MS = 60000; // çevrim içi bilgisi dakikada bir tazelenir

type RelationshipsState = {
  status: LoadStatus;
  relationships: Relationship[];
  reload: () => void; // listeyi sunucudan yeniden yükler
};

/** Bir kullanıcının kurulmuş ilişkileri. Liste açıkken dakikada bir sessizce yenilenir. */
export function useRelationships(userId: string): RelationshipsState {
  const [state, setState] = useState<{ status: LoadStatus; relationships: Relationship[] }>({ status: "loading", relationships: [] });
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    fetchRelationships(userId).then((result) => {
      if (isCancelled) return;
      if (result.error !== null) return setState((current) => ({ ...current, status: "failed" }));
      setState({ status: "ready", relationships: result.data });
    });
    return () => { isCancelled = true; };
  }, [userId, loadAttempt]);

  usePolling(async () => {
    const result = await fetchRelationships(userId);
    if (result.error === null) setState({ status: "ready", relationships: result.data });
  }, REFRESH_INTERVAL_MS);

  function reload() {
    setState((current) => ({ ...current, status: "loading" }));
    setLoadAttempt(loadAttempt + 1);
  }

  return { ...state, reload };
}
