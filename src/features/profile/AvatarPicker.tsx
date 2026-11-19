import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { Avatar } from "../../components/ui/Avatar";
import type { EncodedImage } from "../../lib/encodeImage";
import { prepareAvatar } from "./prepareAvatar";

/** Kullanıcının profil fotoğrafı için yaptığı seçim; kaydedilene kadar hiçbir dosya yüklenmez. */
export type AvatarChoice =
  | { kind: "keep" } // fotoğraf olduğu gibi kalır
  | { kind: "remove" } // fotoğraf kaldırılır
  | { kind: "new"; image: EncodedImage; previewUrl: string }; // yeni fotoğraf seçildi, kaydedilince yüklenir

type Props = {
  currentUrl: string; // şu anki profil fotoğrafı; boşsa yok
  fallbackLetter: string;
  choice: AvatarChoice;
  onChoose: (choice: AvatarChoice) => void;
};

// Fotoğraf seçme alanı: seçilen görsel hemen küçültülür ve önizlenir, yükleme "Kaydet"te yapılır.
export function AvatarPicker({ currentUrl, fallbackLetter, choice, onChoose }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isPreparing, setIsPreparing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Önizleme adresi bellekte yer tutar; seçim değişince ya da ekran kapanınca bırakılır.
  useEffect(() => {
    const previewUrl = choice.kind === "new" ? choice.previewUrl : null;
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [choice]);

  const shownUrl = choice.kind === "new" ? choice.previewUrl : choice.kind === "remove" ? "" : currentUrl;

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ""; // aynı dosya tekrar seçilebilsin
    if (!file) return;

    setError(null);
    setIsPreparing(true);
    const result = await prepareAvatar(file);
    setIsPreparing(false);
    if (result.error !== null) return setError(result.error);
    onChoose({ kind: "new", image: result.data, previewUrl: URL.createObjectURL(result.data.blob) });
  }

  return (
    <div className="avatar-picker">
      <Avatar avatarUrl={shownUrl} fallbackLetter={fallbackLetter} className="avatar--large" />
      <div className="avatar-picker__actions">
        <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={handleFileChange} />
        <button type="button" className="btn btn--small" onClick={() => fileInputRef.current?.click()} disabled={isPreparing}>
          {isPreparing ? "Hazırlanıyor…" : "Fotoğraf seç"}
        </button>
        {shownUrl !== "" && <button type="button" className="btn btn--small" onClick={() => onChoose({ kind: "remove" })} disabled={isPreparing}>Kaldır</button>}
      </div>
      {error && <p role="alert" className="error">{error}</p>}
    </div>
  );
}
