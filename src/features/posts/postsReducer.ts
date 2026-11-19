import type { Post } from "../../domain/types";
import type { LoadStatus } from "../../lib/loadStatus";

export type PostsState = {
  status: LoadStatus;
  posts: Post[]; // en yeni başta
};

export const INITIAL_POSTS_STATE: PostsState = { status: "loading", posts: [] };

export type PostsAction =
  | { type: "loadStarted" }
  | { type: "loaded"; posts: Post[] }
  | { type: "loadFailed" }
  | { type: "postAdded"; post: Post }
  | { type: "postRemoved"; postId: string }
  | { type: "postImageRemoved"; postId: string };

export function postsReducer(state: PostsState, action: PostsAction): PostsState {
  switch (action.type) {
    case "loadStarted":
      return { ...state, status: "loading" };
    case "loaded":
      return { status: "ready", posts: action.posts };
    case "loadFailed":
      return { ...state, status: "failed" };
    case "postAdded":
      return { ...state, posts: [action.post, ...state.posts] };
    case "postRemoved":
      return { ...state, posts: state.posts.filter((post) => post.id !== action.postId) };
    case "postImageRemoved":
      return { ...state, posts: state.posts.map((post) => (post.id === action.postId ? { ...post, image: null } : post)) };
  }
}
