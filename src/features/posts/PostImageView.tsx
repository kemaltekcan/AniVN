import { useState } from "react";
import { ModalFrame } from "../../components/ui/ModalFrame";
import type { PostImage } from "../../domain/types";

type Props = {
  image: PostImage;
  onRequestRemove?: () => void; // verilirse "Görseli kaldır" bağlantısı görünür (sadece kendi gönderimizde)
};

// Gönderinin görseli: akışta küçük önizleme gösterilir, dokununca büyük dosya açılır.
export function PostImageView({ image, onRequestRemove }: Props) {
  const [isViewerOpen, setIsViewerOpen] = useState(false);

  return (
    <>
      <button type="button" className="post-image" onClick={() => setIsViewerOpen(true)} aria-label="Görseli büyüt">
        <img src={image.thumbUrl} alt="Gönderiye eklenmiş görsel" loading="lazy" />
      </button>
      {onRequestRemove && <button type="button" className="link-button" onClick={onRequestRemove}>Görseli kaldır</button>}

      {isViewerOpen && (
        <ModalFrame label="Görsel" onClose={() => setIsViewerOpen(false)}>
          <img className="image-viewer__img" src={image.url} alt="Gönderiye eklenmiş görsel" />
          <button type="button" className="btn btn--wide" onClick={() => setIsViewerOpen(false)} autoFocus>Kapat</button>
        </ModalFrame>
      )}
    </>
  );
}
