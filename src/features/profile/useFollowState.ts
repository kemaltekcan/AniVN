import { useEffect, useState } from "react";
import type { LoadStatus } from "../../lib/loadStatus";
import { useAppState } from "../../state/useAppState";
import { fetchIsFollowing, followPerson, unfollowPerson } from "../people/peopleService";

export type FollowState = {
  status: LoadStatus;
  isFollowing: boolean;
  /** Takip eder ya da bırakır. Hata varsa Türkçe mesajı, yoksa null döndürür. */
  toggle: () => Promise<string | null>;
  reload: () => void;
};

/** Giriş yapan kullanıcı, verilen kişiyi takip ediyor mu; takip et / bırak işlemleri. */
export function useFollowState(targetUserId: string): FollowState {
  const { userId } = useAppState();
  const [state, setState] = useState<{ status: LoadStatus; isFollowing: boolean }>({ status: "loading", isFollowing: false });
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    fetchIsFollowing(userId, targetUserId).then((result) => {
      if (isCancelled) return;
      if (result.error !== null) return setState((current) => ({ ...current, status: "failed" }));
      setState({ status: "ready", isFollowing: result.data });
    });
    return () => { isCancelled = true; };
  }, [userId, targetUserId, loadAttempt]);

  async function toggle() {
    const toggleError = state.isFollowing ? await unfollowPerson(userId, targetUserId) : await followPerson(targetUserId);
    if (toggleError) return toggleError;
    setState({ status: "ready", isFollowing: !state.isFollowing });
    return null;
  }

  function reload() {
    setState((current) => ({ ...current, status: "loading" }));
    setLoadAttempt(loadAttempt + 1);
  }

  return { ...state, toggle, reload };
}
