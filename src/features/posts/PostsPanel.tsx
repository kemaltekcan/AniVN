import { useState } from "react";
import { LoadStatusNotice } from "../../components/LoadStatusNotice";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { excerpt } from "../../domain/format";
import type { Post } from "../../domain/types";
import { PostCard } from "./PostCard";
import { PostComposer } from "./PostComposer";
import { usePosts } from "./usePosts";

const REMOVE_PREVIEW_LENGTH = 20;

export function PostsPanel() {
  const { status, posts, reload, addPost, removePost, removePostImage } = usePosts();
  const [postIdToRemove, setPostIdToRemove] = useState<string | null>(null);
  const [postIdToRemoveImage, setPostIdToRemoveImage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const postToRemove = posts.find((post) => post.id === postIdToRemove);
  const postToRemoveImage = posts.find((post) => post.id === postIdToRemoveImage);

  async function handleConfirmRemove(post: Post) {
    setActionError(await removePost(post));
    setPostIdToRemove(null);
  }

  async function handleConfirmRemoveImage(post: Post) {
    setActionError(await removePostImage(post));
    setPostIdToRemoveImage(null);
  }

  return (
    <>
      <LoadStatusNotice status={status} loadingMessage="Gönderiler yükleniyor…" failedMessage="Gönderiler yüklenemedi." onRetry={reload} />
      {status === "ready" && (
        <>
          <PostComposer onSubmit={addPost} onRemoveImage={removePostImage} />

          {actionError && <p role="alert" className="error">{actionError}</p>}
          {posts.length === 0 && <p className="muted">Henüz gönderi yok. İlk gönderini paylaş.</p>}
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              onRequestRemove={() => setPostIdToRemove(post.id)}
              onRequestRemoveImage={post.image ? () => setPostIdToRemoveImage(post.id) : undefined}
            />
          ))}
        </>
      )}

      {postToRemove && (
        <ConfirmDialog
          message="Gönderiyi silmek istediğinize emin misiniz?"
          detail={`“${excerpt(postToRemove.text, REMOVE_PREVIEW_LENGTH)}”`}
          cancelLabel="Aman diyeyim"
          confirmLabel="Kesinlikle"
          onCancel={() => setPostIdToRemove(null)}
          onConfirm={() => handleConfirmRemove(postToRemove)}
        />
      )}
      {postToRemoveImage && (
        <ConfirmDialog
          message="Bu gönderinin görselini kaldırmak istediğinize emin misiniz?"
          detail="Gönderinin yazısı kalır, sadece görsel silinir."
          cancelLabel="Vazgeçtim"
          confirmLabel="Evet, kaldır"
          onCancel={() => setPostIdToRemoveImage(null)}
          onConfirm={() => handleConfirmRemoveImage(postToRemoveImage)}
        />
      )}
    </>
  );
}
