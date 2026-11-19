import type { Dispatch } from "react";
import { emptyReactions, reactionKey, targetIdOf } from "../../domain/reactions";
import type { PersonSummary, ReactionTarget, ReactionsByKey } from "../../domain/types";
import type { ReactionsAction } from "./reactionsReducer";
import { POST_REACTION_TABLES, REVIEW_REACTION_TABLES, createReactionService } from "./reactionService";

/** Her işlem hata mesajı ya da null ile biter (sunucuya yazılan işlemler başarısız olabilir). */
export type ReactionActions = {
  toggleLike: (target: ReactionTarget) => Promise<string | null>;
  addComment: (target: ReactionTarget, text: string) => Promise<string | null>;
  removeComment: (target: ReactionTarget, commentId: string) => Promise<string | null>;
};

const SERVICES = {
  post: createReactionService(POST_REACTION_TABLES),
  review: createReactionService(REVIEW_REACTION_TABLES),
};

/** Önce sunucuya yazar; başarılıysa ekrandaki durumu günceller. Gönderi ve inceleme aynı akışı kullanır. */
export function createReactionActions(
  userId: string,
  currentPerson: PersonSummary,
  reactionsByKey: ReactionsByKey,
  dispatch: Dispatch<ReactionsAction>,
): ReactionActions {
  return {
    async toggleLike(target) {
      const key = reactionKey(target);
      const service = SERVICES[target.kind];
      const wasLiked = (reactionsByKey[key] ?? emptyReactions()).isLikedByMe;
      const likeError = wasLiked ? await service.removeLike(targetIdOf(target), userId) : await service.addLike(targetIdOf(target));
      if (likeError) return likeError;
      dispatch({ type: "likeSet", key, isLiked: !wasLiked });
      return null;
    },

    async addComment(target, text) {
      const result = await SERVICES[target.kind].addComment(targetIdOf(target), text);
      if (result.error !== null) return result.error;
      dispatch({ type: "commentAdded", key: reactionKey(target), comment: { ...result.data, author: currentPerson } });
      return null;
    },

    async removeComment(target, commentId) {
      const removeError = await SERVICES[target.kind].removeComment(commentId);
      if (removeError) return removeError;
      dispatch({ type: "commentRemoved", key: reactionKey(target), commentId });
      return null;
    },
  };
}
