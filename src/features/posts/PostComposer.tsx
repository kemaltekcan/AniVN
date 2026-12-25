import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { BookIcon, ImageIcon } from "../../components/ui/icons";
import { WorkLabel } from "../../components/WorkLabel";
import { validateNewPost } from "../../domain/posts";
import { MAX_POST_LENGTH } from "../../domain/rules";
import type { Post, Work } from "../../domain/types";
import type { AddPostOutcome } from "./createPostsActions";
import { WorkPickerDialog } from "../works/WorkPickerDialog";
import { ImageLimitDialog } from "./ImageLimitDialog";
import { preparePostImage } from "./preparePostImage";
import type { PreparedPostImage } from "./preparePostImage";

type Props = {
  onSubmit: (text: string, image: PreparedPostImage | null, workId: string | null) => Promise<AddPostOutcome>;
  onRemoveImage: (post: Post) => Promise<string | null>; // hata mesajı ya da null
  autoFocus?: boolean; // Keşfet: kutuya dokunarak açıldığında yazmaya hazır olsun
};

/** Seçilmiş ama henüz paylaşılmamış görsel; önizleme için bellek adresi tutulur. */
type PendingImage = { prepared: PreparedPostImage; previewUrl: string };

export function PostComposer({ onSubmit, onRemoveImage, autoFocus }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [pendingImage, setPendingImage] = useState<PendingImage | null>(null);
  const [work, setWork] = useState<Work | null>(null); // opsiyonel: gönderide gösterilecek eser
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [limitPosts, setLimitPosts] = useState<Post[] | null>(null); // doluysa görsel limiti penceresi açık

  // Önizleme adresi bellekte yer tutar; seçim değişince ya da ekran kapanınca bırakılır.
  useEffect(() => {
    const previewUrl = pendingImage?.previewUrl ?? null;
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [pendingImage]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // aynı dosya tekrar seçilebilsin
    if (!file) return;

    setError(null);
    setNotice(null);
    setIsPreparing(true);
    const result = await preparePostImage(file);
    setIsPreparing(false);
    if (result.error !== null) return setError(result.error);
    setPendingImage({ prepared: result.data, previewUrl: URL.createObjectURL(result.data.thumb.blob) });
  }

  async function handleSubmit() {
    if (isSaving || isPreparing) return;
    const trimmedText = text.trim();
    const validationError = validateNewPost(trimmedText);
    if (validationError) return setError(validationError);

    setNotice(null);
    setIsSaving(true);
    const outcome = await onSubmit(trimmedText, pendingImage?.prepared ?? null, work?.id ?? null);
    setIsSaving(false);

    if (outcome.kind === "added") {
      setError(null);
      setText("");
      setPendingImage(null);
      setWork(null);
    } else if (outcome.kind === "imageLimitReached") {
      setError(null);
      setLimitPosts(outcome.imagePosts);
    } else {
      setError(outcome.message);
    }
  }

  function handleLimitFreed() {
    setLimitPosts(null);
    setNotice("Yer açıldı. Şimdi tekrar Paylaş'a basabilirsin.");
  }

  return (
    <div className="card">
      <textarea value={text} maxLength={MAX_POST_LENGTH} onChange={(e) => setText(e.target.value)} placeholder="Ne düşünüyorsun?" aria-label="Gönderi metni" autoFocus={autoFocus} />
      {pendingImage && (
        <div className="composer-image">
          <img src={pendingImage.previewUrl} alt="Seçilen görselin önizlemesi" />
          <button type="button" className="link-button" onClick={() => setPendingImage(null)}>Görseli çıkar</button>
        </div>
      )}
      {work && (
        <div className="composer-work">
          <WorkLabel work={work} />
          <button type="button" className="link-button" onClick={() => setWork(null)}>Eseri çıkar</button>
        </div>
      )}
      {notice && <p role="status" className="muted">{notice}</p>}
      {error && <p role="alert" className="error">{error}</p>}
      <div className="composer__actions">
        <span className="composer__tools">
          <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleFileChange} />
          <button type="button" className="icon-button" onClick={() => fileInputRef.current?.click()} disabled={isPreparing || isSaving} aria-label="Görsel ekle" title="Görsel ekle">
            <ImageIcon />
          </button>
          <button type="button" className="composer__work-button" onClick={() => setIsPickerOpen(true)} disabled={isSaving}>
            <BookIcon size="1em" className="icon--inline" /> {work ? "Eseri değiştir" : "Eser seç"} <span className="muted">(opsiyonel)</span>
          </button>
          <span className="muted">{isPreparing ? "Görsel hazırlanıyor…" : `${text.length}/${MAX_POST_LENGTH}`}</span>
        </span>
        <button type="button" className="btn btn--primary" onClick={handleSubmit} disabled={isSaving || isPreparing}>{isSaving ? "Paylaşılıyor…" : "Paylaş"}</button>
      </div>

      {isPickerOpen && (
        <WorkPickerDialog
          onSelect={(selectedWork) => {
            setWork(selectedWork);
            setIsPickerOpen(false);
          }}
          onClose={() => setIsPickerOpen(false)}
        />
      )}
      {limitPosts && <ImageLimitDialog imagePosts={limitPosts} onRemoveImage={onRemoveImage} onFreed={handleLimitFreed} onClose={() => setLimitPosts(null)} />}
    </div>
  );
}
