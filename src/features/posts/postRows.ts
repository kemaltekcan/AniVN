import { reactionKey } from "../../domain/reactions";
import type { Post, Reactions, ReactionsByKey } from "../../domain/types";
import { mapWorkRow } from "../library/libraryRows";
import type { WorkRow } from "../library/libraryRows";
import { mapPersonRow, unknownPerson } from "../profile/personRows";
import type { PersonRow } from "../profile/personRows";
import { mapReactionRows } from "../reactions/reactionRows";
import type { CommentRow, LikeRow } from "../reactions/reactionRows";

// Veritabanından gelen gönderi satırı (sütun adları SQL'deki gibi).
export type PostRow = {
  id: string;
  user_id: string;
  body: string;
  image_url: string | null;
  image_thumb_url: string | null;
  created_at: string;
  author: PersonRow | null;
  work: WorkRow | null;
  post_likes: LikeRow[];
  post_comments: CommentRow[];
};

/** Bir gönderi ve beğeni/yorumları (bunlar ayrı bir yerde tutulur). */
export type MappedPostRow = { post: Post; reactions: Reactions };

export function mapPostRow(row: PostRow, currentUserId: string): MappedPostRow {
  const post: Post = {
    id: row.id,
    text: row.body,
    createdAt: Date.parse(row.created_at),
    author: row.author ? mapPersonRow(row.author) : unknownPerson(row.user_id),
    image: row.image_url && row.image_thumb_url ? { url: row.image_url, thumbUrl: row.image_thumb_url } : null,
    work: row.work ? mapWorkRow(row.work) : null,
  };
  return { post, reactions: mapReactionRows(row.post_likes, row.post_comments, currentUserId) };
}

/** Birden fazla gönderinin beğeni/yorumlarını tek tabloda toplar. */
export function collectPostReactions(mappedRows: MappedPostRow[]): ReactionsByKey {
  return Object.fromEntries(mappedRows.map(({ post, reactions }) => [reactionKey({ kind: "post", postId: post.id }), reactions]));
}
