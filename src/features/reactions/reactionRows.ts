import { emptyReactions } from "../../domain/reactions";
import type { Comment, Reactions } from "../../domain/types";
import { mapPersonRow, unknownPerson } from "../profile/personRows";
import type { PersonRow } from "../profile/personRows";

// Veritabanından gelen beğeni ve yorum satırları (gönderi ve inceleme için aynı biçim).
export type LikeRow = { user_id: string };
export type CommentRow = { id: string; body: string; created_at: string; user_id: string; author: PersonRow | null };

export function mapReactionRows(likes: LikeRow[], commentRows: CommentRow[], currentUserId: string): Reactions {
  const comments: Comment[] = commentRows
    .map((comment) => ({
      id: comment.id,
      text: comment.body,
      createdAt: Date.parse(comment.created_at),
      author: comment.author ? mapPersonRow(comment.author) : unknownPerson(comment.user_id),
    }))
    .sort((a, b) => a.createdAt - b.createdAt);

  return {
    ...emptyReactions(),
    isLikedByMe: likes.some((like) => like.user_id === currentUserId),
    likeCount: likes.length,
    comments,
  };
}
