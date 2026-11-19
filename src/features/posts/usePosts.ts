import { useContext } from "react";
import { PostsContext } from "./PostsContext";
import type { PostsContextValue } from "./PostsContext";

export function usePosts(): PostsContextValue {
  const value = useContext(PostsContext);
  if (!value) throw new Error("usePosts, PostsProvider içinde kullanılmalı.");
  return value;
}
