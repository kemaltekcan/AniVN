import { useEffect, useState } from "react";
import type { LoadStatus } from "../../lib/loadStatus";
import { fetchFollowLists } from "../people/peopleService";
import type { FollowLists } from "../people/peopleService";

const EMPTY_LISTS: FollowLists = { following: [], followers: [], followingCount: 0, followerCount: 0 };

type FollowListsState = FollowLists & {
  status: LoadStatus;
  reload: () => void; // listeleri sunucudan yeniden yükler
};

/** Bir kullanıcının takip ettikleri ve takipçileri. */
export function useFollowLists(userId: string): FollowListsState {
  const [state, setState] = useState<{ status: LoadStatus; lists: FollowLists }>({ status: "loading", lists: EMPTY_LISTS });
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    fetchFollowLists(userId).then((result) => {
      if (isCancelled) return;
      if (result.error !== null) return setState((current) => ({ ...current, status: "failed" }));
      setState({ status: "ready", lists: result.data });
    });
    return () => { isCancelled = true; };
  }, [userId, loadAttempt]);

  function reload() {
    setState((current) => ({ ...current, status: "loading" }));
    setLoadAttempt(loadAttempt + 1);
  }

  return { ...state.lists, status: state.status, reload };
}
