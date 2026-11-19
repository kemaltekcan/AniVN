import { emptyReactions, withComment, withLike, withoutComment } from "../../domain/reactions";
import type { Comment, ReactionsByKey } from "../../domain/types";

export type ReactionsAction =
  | { type: "seeded"; reactions: ReactionsByKey }
  | { type: "likeSet"; key: string; isLiked: boolean }
  | { type: "commentAdded"; key: string; comment: Comment }
  | { type: "commentRemoved"; key: string; commentId: string };

/** Tüm ekranlardaki gönderi ve incelemelerin beğeni/yorumları tek yerde durur; böylece her ekranda aynı görünür. */
export function reactionsReducer(state: ReactionsByKey, action: ReactionsAction): ReactionsByKey {
  switch (action.type) {
    case "seeded":
      return { ...state, ...action.reactions };
    case "likeSet":
      return { ...state, [action.key]: withLike(state[action.key] ?? emptyReactions(), action.isLiked) };
    case "commentAdded":
      return { ...state, [action.key]: withComment(state[action.key] ?? emptyReactions(), action.comment) };
    case "commentRemoved":
      return { ...state, [action.key]: withoutComment(state[action.key] ?? emptyReactions(), action.commentId) };
  }
}
