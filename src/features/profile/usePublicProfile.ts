import { useEffect, useState } from "react";
import type { LibraryEntry, Post, Profile } from "../../domain/types";
import type { LoadStatus } from "../../lib/loadStatus";
import { useAppState } from "../../state/useAppState";
import { fetchLibrary } from "../library/libraryService";
import { fetchPosts } from "../posts/postsService";
import { useReactions } from "../reactions/useReactions";
import { fetchProfile } from "./profileService";

type PublicProfileState = {
  status: LoadStatus;
  profile: Profile | null; // status "ready" iken her zaman dolu
  posts: Post[];
  entries: LibraryEntry[];
};

export type PublicProfile = PublicProfileState & {
  reload: () => void; // yükleme başarısız olursa tekrar dener
};

/** Başka bir kullanıcının profilini, gönderilerini ve listesini sunucudan yükler. */
export function usePublicProfile(profileUserId: string): PublicProfile {
  const { userId: viewerId } = useAppState();
  const { seedReactions } = useReactions();
  const [state, setState] = useState<PublicProfileState>({ status: "loading", profile: null, posts: [], entries: [] });
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    Promise.all([fetchProfile(profileUserId), fetchPosts(profileUserId, viewerId), fetchLibrary(profileUserId, viewerId)]).then(
      ([profile, posts, library]) => {
        if (isCancelled) return;
        if (!profile || posts.error !== null || library.error !== null) {
          return setState((current) => ({ ...current, status: "failed" }));
        }
        seedReactions({ ...posts.data.reactions, ...library.data.reactions });
        setState({ status: "ready", profile, posts: posts.data.posts, entries: library.data.entries });
      },
    );
    return () => { isCancelled = true; };
  }, [profileUserId, viewerId, loadAttempt, seedReactions]);

  function reload() {
    setState((current) => ({ ...current, status: "loading" }));
    setLoadAttempt(loadAttempt + 1);
  }

  return { ...state, reload };
}
