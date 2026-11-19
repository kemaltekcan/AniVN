import { useEffect, useReducer, useState } from "react";
import type { ReactNode } from "react";
import { useReactions } from "../reactions/useReactions";
import { LibraryContext } from "./LibraryContext";
import { INITIAL_LIBRARY_STATE, libraryReducer } from "./libraryReducer";
import { fetchLibrary } from "./libraryService";
import { createLibraryActions } from "./useLibraryActions";

type Props = {
  userId: string;
  children: ReactNode;
};

// Giriş yapan kullanıcının listesini sunucudan yükler ve uygulamaya dağıtır.
export function LibraryProvider({ userId, children }: Props) {
  const [state, dispatch] = useReducer(libraryReducer, INITIAL_LIBRARY_STATE);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const { seedReactions } = useReactions();

  useEffect(() => {
    let isCancelled = false;
    fetchLibrary(userId, userId).then((result) => {
      if (isCancelled) return;
      if (result.error !== null) return dispatch({ type: "loadFailed" });
      seedReactions(result.data.reactions);
      dispatch({ type: "loaded", entries: result.data.entries });
    });
    return () => { isCancelled = true; };
  }, [userId, loadAttempt, seedReactions]);

  function reload() {
    dispatch({ type: "loadStarted" });
    setLoadAttempt(loadAttempt + 1);
  }

  const actions = createLibraryActions(userId, state.entries, dispatch);

  return (
    <LibraryContext.Provider value={{ status: state.status, entries: state.entries, reload, ...actions }}>
      {children}
    </LibraryContext.Provider>
  );
}
