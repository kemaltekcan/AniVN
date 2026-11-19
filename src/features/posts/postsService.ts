import { WRITING_BANNED_ERROR, WRITING_BANNED_MESSAGE } from "../../domain/moderation";
import type { Post, PostImage, ReactionsByKey } from "../../domain/types";
import { supabase } from "../../lib/supabaseClient";
import { failed, succeeded } from "../../lib/serviceResult";
import type { ServiceResult } from "../../lib/serviceResult";
import { WORK_COLUMNS } from "../library/libraryRows";
import { PERSON_COLUMNS } from "../profile/personRows";
import { POST_REACTION_TABLES, reactionColumns } from "../reactions/reactionService";
import { collectPostReactions, mapPostRow } from "./postRows";
import type { PostRow } from "./postRows";

// Bir gönderi, yazanı, beğeni ve yorumlarıyla birlikte tek sorguda gelir.
export const POST_COLUMNS = `id, user_id, body, image_url, image_thumb_url, created_at, author:profiles!user_id(${PERSON_COLUMNS}), work:works(${WORK_COLUMNS}), ${reactionColumns(POST_REACTION_TABLES)}`;

const OWN_POSTS_LIMIT = 100;
const IMAGE_POSTS_LIMIT = 20; // görsel limiti 5; kontrol için bu kadarı yeter

/** Veritabanı görsel limitini aşan gönderiyi reddederse addPost bu metni hata olarak döndürür (kullanıcıya gösterilmez). */
export const IMAGE_LIMIT_REACHED = "image_limit_reached";

/** Bir kullanıcının gönderileri ve beğeni/yorumları. */
export type LoadedPosts = { posts: Post[]; reactions: ReactionsByKey };

/** authorId: gönderilerini istediğimiz kişi; viewerId: bakan kişi (beğenisini ayırt etmek için). */
export async function fetchPosts(authorId: string, viewerId: string): Promise<ServiceResult<LoadedPosts>> {
  // Gönderiler herkese açık olduğu için kimin gönderilerini istediğimiz açıkça seçilir.
  const { data, error } = await supabase
    .from("posts")
    .select(POST_COLUMNS)
    .eq("user_id", authorId)
    .order("created_at", { ascending: false })
    .limit(OWN_POSTS_LIMIT);
  if (error) return failed("Gönderiler yüklenemedi.");

  const mappedRows = (data as unknown as PostRow[]).map((row) => mapPostRow(row, viewerId));
  return succeeded({ posts: mappedRows.map(({ post }) => post), reactions: collectPostReactions(mappedRows) });
}

/** Kullanıcının görselli gönderileri, en eskisi başta (görsel limitine ulaşınca hangisinin kaldırılacağını seçmek için). */
export async function fetchOwnImagePosts(userId: string): Promise<ServiceResult<Post[]>> {
  const { data, error } = await supabase
    .from("posts")
    .select(POST_COLUMNS)
    .eq("user_id", userId)
    .not("image_url", "is", null)
    .order("created_at", { ascending: true })
    .limit(IMAGE_POSTS_LIMIT);
  if (error) return failed("Görselli gönderilerin yüklenemedi.");
  return succeeded((data as unknown as PostRow[]).map((row) => mapPostRow(row, userId).post));
}

/** Görsel varsa dosyaları önceden yüklenmiş olmalıdır; image bağlantıları gönderiyle birlikte kaydedilir. workId: gönderiye eklenen eser (opsiyonel). */
export async function addPost(userId: string, text: string, image: PostImage | null, workId: string | null): Promise<ServiceResult<Post>> {
  const { data, error } = await supabase
    .from("posts")
    .insert({ body: text, image_url: image?.url ?? null, image_thumb_url: image?.thumbUrl ?? null, work_id: workId })
    .select(POST_COLUMNS)
    .single();
  if (error) {
    if (error.message === WRITING_BANNED_ERROR) return failed(WRITING_BANNED_MESSAGE);
    return failed(error.message === IMAGE_LIMIT_REACHED ? IMAGE_LIMIT_REACHED : "Gönderi paylaşılamadı. Tekrar dene.");
  }
  return succeeded(mapPostRow(data as unknown as PostRow, userId).post);
}

/** Gönderi kalır, sadece görselin bağlantısı silinir. Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function removePostImageLink(postId: string): Promise<string | null> {
  const { data, error } = await supabase.from("posts").update({ image_url: null, image_thumb_url: null }).eq("id", postId).select("id");
  // Güvenlik kuralı izin vermezse hata değil, sıfır satır güncellenir.
  if (error || (data as unknown[]).length === 0) return "Görsel kaldırılamadı. Tekrar dene.";
  return null;
}

/** Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function removePost(postId: string): Promise<string | null> {
  const { error } = await supabase.from("posts").delete().eq("id", postId);
  return error ? "Gönderi silinemedi. Tekrar dene." : null;
}
