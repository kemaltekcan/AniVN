import { useState } from "react";
import type { FormEvent } from "react";
import { MAX_BIO_LENGTH, MAX_DISPLAY_NAME_LENGTH, containsLink } from "../../domain/rules";
import type { Profile } from "../../domain/types";
import { useAppState } from "../../state/useAppState";
import { AvatarPicker } from "./AvatarPicker";
import type { AvatarChoice } from "./AvatarPicker";
import { removeAvatarFile, uploadAvatar } from "./avatarService";
import { ArrowLeftIcon } from "../../components/ui/icons";

type Props = {
  profile: Profile;
  onSave: (profile: Profile) => Promise<string | null>; // hata mesajı ya da null
  onCancel: () => void;
};

function validateProfile(profile: Profile): string | null {
  if (containsLink(profile.displayName) || containsLink(profile.bio)) {
    return "Kullanıcı adında ve biyografide link paylaşılamaz.";
  }
  return null;
}

export function EditProfileForm({ profile, onSave, onCancel }: Props) {
  const { userId } = useAppState();
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [bio, setBio] = useState(profile.bio);
  const [avatarChoice, setAvatarChoice] = useState<AvatarChoice>({ kind: "keep" });
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const updated: Profile = { ...profile, displayName: displayName.trim(), bio: bio.trim() };
    const validationError = validateProfile(updated);
    if (validationError) return setError(validationError);

    setError(null);
    setIsSaving(true);

    // Yeni fotoğraf seçildiyse önce yüklenir; profil kaydedilemezse yüklenen dosya geri silinir.
    let avatarUrl = profile.avatarUrl;
    let uploadedUrl: string | null = null;
    if (avatarChoice.kind === "remove") avatarUrl = "";
    if (avatarChoice.kind === "new") {
      const upload = await uploadAvatar(userId, avatarChoice.image);
      if (upload.error !== null) {
        setIsSaving(false);
        return setError(upload.error);
      }
      uploadedUrl = upload.data;
      avatarUrl = upload.data;
    }

    const saveError = await onSave({ ...updated, avatarUrl });
    if (saveError) {
      if (uploadedUrl) await removeAvatarFile(uploadedUrl);
      setIsSaving(false);
      return setError(saveError);
    }

    // Kayıt başarılı: yer açmak için eski fotoğrafın dosyası silinir (bizim depomuzdaysa).
    if (profile.avatarUrl && avatarUrl !== profile.avatarUrl) await removeAvatarFile(profile.avatarUrl);
    setIsSaving(false);
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="screen-header">
        <button type="button" className="round-button" onClick={onCancel} aria-label="Geri"><ArrowLeftIcon /></button>
        <strong>Profili düzenle</strong>
        <span className="screen-header__spacer" />
      </div>

      <AvatarPicker
        currentUrl={profile.avatarUrl}
        fallbackLetter={(displayName || profile.nick).slice(0, 1).toUpperCase()}
        choice={avatarChoice}
        onChoose={setAvatarChoice}
      />

      <div className="card">
        <label htmlFor="display-name">Kullanıcı adı</label>
        <input id="display-name" value={displayName} maxLength={MAX_DISPLAY_NAME_LENGTH} placeholder="Boş bırakırsan nick görünür" onChange={(e) => setDisplayName(e.target.value)} />

        <label htmlFor="nick">Nick</label>
        <input id="nick" value={`@${profile.nick}`} disabled />
        <p className="muted">Nick değiştirilemez.</p>

        <label htmlFor="bio">Biyografi</label>
        <textarea id="bio" value={bio} maxLength={MAX_BIO_LENGTH} onChange={(e) => setBio(e.target.value)} />
        {error && <p role="alert" className="error">{error}</p>}
      </div>
      <button type="submit" className="btn btn--primary btn--wide" disabled={isSaving}>{isSaving ? "Kaydediliyor…" : "Kaydet"}</button>
    </form>
  );
}
