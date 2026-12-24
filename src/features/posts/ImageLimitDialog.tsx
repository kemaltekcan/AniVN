import { useState } from "react";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { excerpt, formatTimestamp } from "../../domain/format";
import { MAX_POST_IMAGES } from "../../domain/rules";
import type { Post } from "../../domain/types";
import { CloseIcon } from "../../components/ui/icons";

const PREVIEW_LENGTH = 40;

type Props = {
  imagePosts: Post[]; // görseli olan gönderiler, en eskisi başta
  onRemoveImage: (post: Post) => Promise<string | null>; // hata mesajı ya da null
  onFreed: () => void; // bir görsel kaldırılıp yer açılınca çağrılır
  onClose: () => void;
};

// Görsel limiti dolunca açılır: gönderiyi silmeden, eski bir gönderinin görselini kaldırmayı önerir.
export function ImageLimitDialog({ imagePosts, onRemoveImage, onFreed, onClose }: Props) {
  const [posts, setPosts] = useState(imagePosts);
  const [postToRemove, setPostToRemove] = useState<Post | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function handleConfirmRemove(post: Post) {
    if (isBusy) return;
    setIsBusy(true);
    const removeError = await onRemoveImage(post);
    setIsBusy(false);
    setPostToRemove(null);
    if (removeError) return setError(removeError);

    setError(null);
    const remaining = posts.filter((other) => other.id !== post.id);
    setPosts(remaining);
    if (remaining.length < MAX_POST_IMAGES) onFreed();
  }

  return (
    <ModalFrame label="Görsel limitine ulaştın" onClose={onClose}>
      <div className="dialog__header">
        <strong>Görsel limitine ulaştın ({MAX_POST_IMAGES}/{MAX_POST_IMAGES})</strong>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Kapat"><CloseIcon /></button>
      </div>
      <p className="muted">Yeni bir görsel eklemek için eski bir gönderinin görselini kaldır. Gönderinin yazısı silinmez.</p>

      <div className="image-limit__list">
        {posts.map((post) => (
          <div key={post.id} className="image-limit__row">
            {post.image && <img className="image-limit__thumb" src={post.image.thumbUrl} alt="Gönderinin görseli" loading="lazy" />}
            <div className="image-limit__text">
              <div>{excerpt(post.text, PREVIEW_LENGTH)}</div>
              <div className="muted">{formatTimestamp(post.createdAt)}</div>
            </div>
            <button type="button" className="btn btn--small" onClick={() => setPostToRemove(post)}>Görseli kaldır</button>
          </div>
        ))}
      </div>
      {error && <p role="alert" className="error">{error}</p>}

      {postToRemove && (
        <ConfirmDialog
          message="Bu gönderinin görselini kaldırmak istediğinize emin misiniz?"
          detail="Gönderinin yazısı kalır, sadece görsel silinir."
          cancelLabel="Vazgeçtim"
          confirmLabel="Evet, kaldır"
          onCancel={() => setPostToRemove(null)}
          onConfirm={() => handleConfirmRemove(postToRemove)}
        />
      )}
    </ModalFrame>
  );
}
