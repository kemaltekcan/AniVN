import { LoadStatusNotice } from "../../components/LoadStatusNotice";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { PersonRow } from "../../components/PersonRow";
import type { PersonSummary } from "../../domain/types";
import type { LoadStatus } from "../../lib/loadStatus";
import { CloseIcon } from "../../components/ui/icons";

export type PeopleListKind = "following" | "followers";

const TEXTS: Record<"own" | "other", Record<PeopleListKind, { title: string; empty: string }>> = {
  own: {
    following: { title: "Takip ettiklerin", empty: "Henüz kimseyi takip etmiyorsun." },
    followers: { title: "Takipçilerin", empty: "Henüz takipçin yok." },
  },
  other: {
    following: { title: "Takip ettikleri", empty: "Henüz kimseyi takip etmiyor." },
    followers: { title: "Takipçileri", empty: "Henüz takipçisi yok." },
  },
};

type Props = {
  kind: PeopleListKind;
  people: PersonSummary[];
  status: LoadStatus;
  isOwnProfile: boolean;
  actionError?: string | null; // "Takibi bırak" / "Takipçiyi çıkar" hatası
  onRemovePerson?: (person: PersonSummary) => void; // verilirse (kendi profilimiz) her satırda eylem düğmesi görünür
  onSelectPerson: (person: PersonSummary) => void;
  onRetry: () => void;
  onClose: () => void;
};

export function PeopleDialog({ kind, people, status, isOwnProfile, actionError, onRemovePerson, onSelectPerson, onRetry, onClose }: Props) {
  const { title, empty } = TEXTS[isOwnProfile ? "own" : "other"][kind];

  return (
    <ModalFrame label={title} onClose={onClose}>
      <div className="dialog__header">
        <strong>{title}</strong>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Kapat" autoFocus><CloseIcon /></button>
      </div>

      {actionError && <p role="alert" className="error">{actionError}</p>}
      <div className="people-list">
        <LoadStatusNotice status={status} loadingMessage="Yükleniyor…" failedMessage="Liste yüklenemedi." onRetry={onRetry} />
        {status === "ready" && people.length === 0 && <p className="muted">{empty}</p>}
        {status === "ready" && people.map((person) => (
          <PersonRow
            key={person.id}
            person={person}
            onSelect={onSelectPerson}
            action={onRemovePerson && (
              <button type="button" className="btn btn--small" onClick={() => onRemovePerson(person)}>
                {kind === "following" ? "Takibi bırak" : "Takipçiyi çıkar"}
              </button>
            )}
          />
        ))}
      </div>
    </ModalFrame>
  );
}
