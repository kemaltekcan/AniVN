import { useState } from "react";
import { LoadStatusNotice } from "../../components/LoadStatusNotice";
import { Avatar } from "../../components/ui/Avatar";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { profileTitle } from "../../domain/profile";
import type { PersonSummary } from "../../domain/types";
import { useBlockedUsers } from "./useBlockedUsers";
import { CloseIcon } from "../../components/ui/icons";

type Props = { onClose: () => void };

// Engellediklerim: her kişinin yanında engeli kaldırma düğmesi (onay ister).
export function BlockedUsersDialog({ onClose }: Props) {
  const { status, people, reload, unblock } = useBlockedUsers();
  const [personToUnblock, setPersonToUnblock] = useState<PersonSummary | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  async function handleConfirmUnblock(person: PersonSummary) {
    if (isBusy) return;
    setIsBusy(true);
    setError(await unblock(person));
    setIsBusy(false);
    setPersonToUnblock(null);
  }

  return (
    <ModalFrame label="Engellediklerim" onClose={onClose}>
      <div className="dialog__header">
        <strong>Engellediklerim</strong>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Kapat" autoFocus><CloseIcon /></button>
      </div>

      <div className="people-list">
        <LoadStatusNotice status={status} loadingMessage="Yükleniyor…" failedMessage="Liste yüklenemedi." onRetry={reload} />
        {status === "ready" && people.length === 0 && <p className="muted">Kimseyi engellemedin.</p>}
        {status === "ready" && people.map((person) => {
          const title = profileTitle(person);
          return (
            <div key={person.id} className="people-row">
              <Avatar avatarUrl={person.avatarUrl} fallbackLetter={title.replace("@", "").slice(0, 1).toUpperCase()} className="author-line__avatar" />
              <div className="people-row__text">
                <strong>{title}</strong>
                {person.displayName && <div className="muted">@{person.nick}</div>}
              </div>
              <button type="button" className="btn btn--small" onClick={() => setPersonToUnblock(person)}>Engeli kaldır</button>
            </div>
          );
        })}
      </div>
      {error && <p role="alert" className="error">{error}</p>}

      {personToUnblock && (
        <ConfirmDialog
          message={`${profileTitle(personToUnblock)} kişisinin engelini kaldırmak istediğinize emin misiniz?`}
          detail="Birbirinizin içeriklerini tekrar görebilirsiniz. Engellenirken silinen takipler geri gelmez."
          cancelLabel="Vazgeçtim"
          confirmLabel="Evet, kaldır"
          onCancel={() => setPersonToUnblock(null)}
          onConfirm={() => handleConfirmUnblock(personToUnblock)}
        />
      )}
    </ModalFrame>
  );
}
