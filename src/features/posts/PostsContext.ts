import { createContext } from "react";
import type { Post } from "../../domain/types";
import type { LoadStatus } from "../../lib/loadStatus";
import type { PostsActions } from "./createPostsActions";

export type PostsContextValue = PostsActions & {
  status: LoadStatus;
  posts: Post[];
  reload: () => void; // yükleme başarısız olursa tekrar dener
};

export const PostsContext = createContext<PostsContextValue | null>(null);
