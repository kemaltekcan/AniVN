import { WRITING_BANNED_ERROR, WRITING_BANNED_MESSAGE } from "../../domain/moderation";
import type { Comment } from "../../domain/types";
import { PERSON_COLUMNS } from "../profile/personRows";
import { supabase } from "../../lib/supabaseClient";
import { failed, succeeded } from "../../lib/serviceResult";
import type { ServiceResult } from "../../lib/serviceResult";

/** Beğeni ve yorum tablolarının adı ve bağlı oldukları içeriğin sütunu. */
export type ReactionTables = {
  likes: string;
  comments: string;
  targetColumn: "library_entry_id" | "post_id";
};

export const REVIEW_REACTION_TABLES: ReactionTables = { likes: "review_likes", comments: "review_comments", targetColumn: "library_entry_id" };
export const POST_REACTION_TABLES: ReactionTables = { likes: "post_likes", comments: "post_comments", targetColumn: "post_id" };

/** İçeriği çekerken beğeni ve yorumları da getiren sorgu parçası. */
export function reactionColumns(tables: ReactionTables): string {
  return `${tables.likes}(user_id), ${tables.comments}(id, body, created_at, user_id, author:profiles!user_id(${PERSON_COLUMNS}))`;
}

/** Sunucunun yeni yorum için döndürdüğü bilgi; yazan kişiyi ekran ekler. */
export type NewComment = Omit<Comment, "author">;

export type ReactionService = {
  addLike: (targetId: string) => Promise<string | null>;
  removeLike: (targetId: string, userId: string) => Promise<string | null>;
  addComment: (targetId: string, text: string) => Promise<ServiceResult<NewComment>>;
  removeComment: (commentId: string) => Promise<string | null>;
};

const UNIQUE_VIOLATION = "23505";

/** Hata varsa Türkçe mesajı, yoksa null döndüren beğeni ve yorum işlemleri. */
export function createReactionService(tables: ReactionTables): ReactionService {
  return {
    // Zaten beğenilmişse (başka bir sekmeden vb.) hata sayılmaz.
    async addLike(targetId) {
      const likes = supabase.from(tables.likes);
      // Sütun adı değişken olunca Supabase'in tip kontrolü takılıyor; bu yüzden iki durum ayrı yazıldı.
      const { error } = await (tables.targetColumn === "post_id"
        ? likes.insert({ post_id: targetId })
        : likes.insert({ library_entry_id: targetId }));
      return error && error.code !== UNIQUE_VIOLATION ? "Beğeni kaydedilemedi. Tekrar dene." : null;
    },

    async removeLike(targetId, userId) {
      const { error } = await supabase.from(tables.likes).delete().eq(tables.targetColumn, targetId).eq("user_id", userId);
      return error ? "Beğeni geri alınamadı. Tekrar dene." : null;
    },

    async addComment(targetId, text) {
      const { data, error } = await supabase
        .from(tables.comments)
        .insert({ [tables.targetColumn]: targetId, body: text })
        .select("id, body, created_at")
        .single();
      if (error) return failed(error.message === WRITING_BANNED_ERROR ? WRITING_BANNED_MESSAGE : "Yorum gönderilemedi. Tekrar dene.");

      const row = data as unknown as { id: string; body: string; created_at: string };
      return succeeded({ id: row.id, text: row.body, createdAt: Date.parse(row.created_at) });
    },

    async removeComment(commentId) {
      const { error } = await supabase.from(tables.comments).delete().eq("id", commentId);
      return error ? "Yorum silinemedi. Tekrar dene." : null;
    },
  };
}
