import type { Dispatch } from "react";
import { MAX_POST_IMAGES } from "../../domain/rules";
import type { Post, PostImage } from "../../domain/types";
import { removePostImageFiles, uploadPostImage } from "./postImageService";
import type { PreparedPostImage } from "./preparePostImage";
import { IMAGE_LIMIT_REACHED, addPost, fetchOwnImagePosts, removePost, removePostImageLink } from "./postsService";
import type { PostsAction } from "./postsReducer";

/** Gönderi paylaşma sonucu. Görsel limiti dolduysa, kaldırılabilecek görselli gönderiler de gelir. */
export type AddPostOutcome =
  | { kind: "added" }
  | { kind: "failed"; message: string }
  | { kind: "imageLimitReached"; imagePosts: Post[] };

/** Her işlem sunucuya yazılır; başarılı olursa ekrandaki liste güncellenir. Hata varsa Türkçe mesajı, yoksa null döner. */
export type PostsActions = {
  addPost: (text: string, image: PreparedPostImage | null, workId: string | null) => Promise<AddPostOutcome>;
  removePost: (post: Post) => Promise<string | null>;
  /** Gönderi kalır, sadece görseli kaldırılır. */
  removePostImage: (post: Post) => Promise<string | null>;
};

// isImageLimitExempt: moderatörlerde görselli gönderi sınırı uygulanmaz (sunucu da aynı kuralı uygular: 037).
export function createPostsActions(userId: string, dispatch: Dispatch<PostsAction>, isImageLimitExempt: boolean): PostsActions {
  return {
    async addPost(text, image, workId) {
      // Limit doluysa dosyalar boşuna yüklenmesin diye önce kontrol edilir (veritabanı da ayrıca zorlar).
      if (image && !isImageLimitExempt) {
        const existing = await fetchOwnImagePosts(userId);
        if (existing.error !== null) return { kind: "failed", message: existing.error };
        if (existing.data.length >= MAX_POST_IMAGES) return { kind: "imageLimitReached", imagePosts: existing.data };
      }

      let uploadedImage: PostImage | null = null;
      if (image) {
        const upload = await uploadPostImage(userId, image);
        if (upload.error !== null) return { kind: "failed", message: upload.error };
        uploadedImage = upload.data;
      }

      const result = await addPost(userId, text, uploadedImage, workId);
      if (result.error !== null) {
        if (uploadedImage) await removePostImageFiles(uploadedImage);
        if (result.error === IMAGE_LIMIT_REACHED) {
          const latest = await fetchOwnImagePosts(userId);
          return { kind: "imageLimitReached", imagePosts: latest.error === null ? latest.data : [] };
        }
        return { kind: "failed", message: result.error };
      }
      dispatch({ type: "postAdded", post: result.data });
      return { kind: "added" };
    },

    async removePost(post) {
      const removeError = await removePost(post.id);
      if (removeError) return removeError;
      if (post.image) await removePostImageFiles(post.image);
      dispatch({ type: "postRemoved", postId: post.id });
      return null;
    },

    async removePostImage(post) {
      const removeError = await removePostImageLink(post.id);
      if (removeError) return removeError;
      if (post.image) await removePostImageFiles(post.image);
      dispatch({ type: "postImageRemoved", postId: post.id });
      return null;
    },
  };
}
