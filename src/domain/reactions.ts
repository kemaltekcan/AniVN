import { MAX_COMMENT_LENGTH, containsLink } from "./rules";
import type { Comment, ReactionTarget, Reactions } from "./types";

export function emptyReactions(): Reactions {
  return { isLikedByMe: false, likeCount: 0, comments: [] };
}

export function targetIdOf(target: ReactionTarget): string {
  return target.kind === "review" ? target.entryId : target.postId;
}

/** Aynı içerik farklı ekranlarda görünse de beğeni ve yorumları tek yerde tutmak için kullanılan anahtar. */
export function reactionKey(target: ReactionTarget): string {
  return `${target.kind}:${targetIdOf(target)}`;
}

/** Beğeniyi verir ya da geri alır; durum zaten aynıysa sayıyı bozmaz. */
export function withLike(reactions: Reactions, isLiked: boolean): Reactions {
  if (reactions.isLikedByMe === isLiked) return reactions;
  return { ...reactions, isLikedByMe: isLiked, likeCount: reactions.likeCount + (isLiked ? 1 : -1) };
}

export function withComment(reactions: Reactions, comment: Comment): Reactions {
  return { ...reactions, comments: [...reactions.comments, comment] };
}

export function withoutComment(reactions: Reactions, commentId: string): Reactions {
  return { ...reactions, comments: reactions.comments.filter((comment) => comment.id !== commentId) };
}

export function validateComment(text: string): string | null {
  if (text === "") return "Bir şey yaz.";
  if (text.length > MAX_COMMENT_LENGTH) return `Yorum en fazla ${MAX_COMMENT_LENGTH} karakter olabilir.`;
  if (containsLink(text)) return "Yorumlarda link paylaşılamaz.";
  return null;
}
