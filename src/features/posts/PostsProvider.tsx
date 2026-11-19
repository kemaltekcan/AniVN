import { useEffect, useReducer, useState } from "react";
import type { ReactNode } from "react";
import { useModeration } from "../moderation/useModeration";
import { useReactions } from "../reactions/useReactions";
import { createPostsActions } from "./createPostsActions";
import { PostsContext } from "./PostsContext";
import { fetchPosts } from "./postsService";
import { INITIAL_POSTS_STATE, postsReducer } from "./postsReducer";

type Props = {
  userId: string;
  children: ReactNode;
};

// Giriş yapan kullanıcının gönderilerini sunucudan yükler ve uygulamaya dağıtır.
export function PostsProvider({ userId, children }: Props) {
  const [state, dispatch] = useReducer(postsReducer, INITIAL_POSTS_STATE);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const { seedReactions } = useReactions();
  const { isModerator } = useModeration();

  useEffect(() => {
    let isCancelled = false;
    fetchPosts(userId, userId).then((result) => {
      if (isCancelled) return;
      if (result.error !== null) return dispatch({ type: "loadFailed" });
      seedReactions(result.data.reactions);
      dispatch({ type: "loaded", posts: result.data.posts });
    });
    return () => { isCancelled = true; };
  }, [userId, loadAttempt, seedReactions]);

  function reload() {
    dispatch({ type: "loadStarted" });
    setLoadAttempt(loadAttempt + 1);
  }

  const actions = createPostsActions(userId, dispatch, isModerator);

  return (
    <PostsContext.Provider value={{ status: state.status, posts: state.posts, reload, ...actions }}>
      {children}
    </PostsContext.Provider>
  );
}
