import { useState } from "react";
import { LoadStatusNotice } from "../../components/LoadStatusNotice";
import { Avatar } from "../../components/ui/Avatar";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { RELATIONSHIP_LABELS, describePresence, isOnline, sortRelationships } from "../../domain/relationships";
import type { Relationship } from "../../domain/relationships";
import { profileTitle } from "../../domain/profile";
import type { LoadStatus } from "../../lib/loadStatus";
import { removeRelationship } from "./relationshipsService";

type Props = {
  relationships: Relationship[];
  status: LoadStatus;
  viewerId: string;
  isOwnProfile: boolean; // sadece kendi profilimizde "İlişkiyi kaldır" görünür
  onOpenProfile: (personId: string) => void;
  onRetry: () => void;
  onChanged: () => void; // ilişki kaldırılınca listeyi yenilemek için
};

// Profildeki "İlişkiler" sekmesi: kurulan ilişkiler dikdörtgen kutularda; çevrim içi olanlar üstte.
// Çevrim içi bilgisi sadece veritabanı izin verirse gelir (profil sahibi ve ilişkideki kişi); gelmeyen kutuda yazı çıkmaz.
export function RelationshipsPanel({ relationships, status, viewerId, isOwnProfile, onOpenProfile, onRetry, onChanged }: Props) {
  const [relationshipToRemove, setRelationshipToRemove] = useState<Relationship | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function confirmRemove(relationship: Relationship) {
    setRelationshipToRemove(null);
    const removeError = await removeRelationship(relationship.person.id);
    setError(removeError);
    onChanged();
  }

  return (
    <>
      <LoadStatusNotice status={status} loadingMessage="İlişkiler yükleniyor…" failedMessage="İlişkiler yüklenemedi." onRetry={onRetry} />
      {status === "ready" && relationships.length === 0 && <p className="muted">Henüz ilişki yok.</p>}
      {error && <p role="alert" className="error">{error}</p>}
      {sortRelationships(relationships).map((relationship) => {
        const title = profileTitle(relationship.person);
        const presence = relationship.person.id === viewerId ? "" : describePresence(relationship.lastSeenAt);
        return (
          <div key={relationship.id} className="relationship-card">
            <button type="button" className="relationship-card__main" onClick={() => onOpenProfile(relationship.person.id)}>
              <Avatar avatarUrl={relationship.person.avatarUrl} fallbackLetter={title.replace("@", "").slice(0, 1).toUpperCase()} className="author-line__avatar" />
              <span className="relationship-card__text">
                <strong>{title}</strong>
                <span className="tag">{RELATIONSHIP_LABELS[relationship.kind]}</span>
                {presence && (
                  <span className={isOnline(relationship.lastSeenAt) ? "presence presence--online" : "presence"}>{presence}</span>
                )}
              </span>
            </button>
            {isOwnProfile && (
              <button type="button" className="link-button" onClick={() => setRelationshipToRemove(relationship)}>Kaldır</button>
            )}
          </div>
        );
      })}
      {relationshipToRemove && (
        <ConfirmDialog
          message="İlişkiyi kaldırmak istediğine emin misin?"
          detail={`${profileTitle(relationshipToRemove.person)} ile olan ${RELATIONSHIP_LABELS[relationshipToRemove.kind]} ilişkisi sona erer. Sonradan yeniden istek gönderebilirsiniz.`}
          cancelLabel="Vazgeç"
          confirmLabel="Evet, kaldır"
          onCancel={() => setRelationshipToRemove(null)}
          onConfirm={() => confirmRemove(relationshipToRemove)}
        />
      )}
    </>
  );
}
