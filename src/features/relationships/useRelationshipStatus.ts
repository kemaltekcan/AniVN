import { useEffect, useState } from "react";
import type { RelationshipStatus } from "../../domain/relationships";
import type { LoadStatus } from "../../lib/loadStatus";
import { fetchRelationshipStatus } from "./relationshipsService";

type RelationshipStatusState = {
  status: LoadStatus;
  data: RelationshipStatus | null;
  reload: () => void;
};

/** Giriş yapan kullanıcı ile başka bir kişi arasındaki takip, istek ve ilişki durumu. */
export function useRelationshipStatus(otherUserId: string): RelationshipStatusState {
  const [state, setState] = useState<{ status: LoadStatus; data: RelationshipStatus | null }>({ status: "loading", data: null });
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    fetchRelationshipStatus(otherUserId).then((result) => {
      if (isCancelled) return;
      if (result.error !== null) return setState((current) => ({ ...current, status: "failed" }));
      setState({ status: "ready", data: result.data });
    });
    return () => { isCancelled = true; };
  }, [otherUserId, loadAttempt]);

  function reload() {
    setLoadAttempt(loadAttempt + 1); // eski bilgi yeni gelene kadar ekranda kalır; düğme titremez
  }

  return { ...state, reload };
}
