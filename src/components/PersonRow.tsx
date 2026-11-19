import type { ReactNode } from "react";
import { profileTitle } from "../domain/profile";
import type { PersonSummary } from "../domain/types";
import { Avatar } from "./ui/Avatar";

type Props = {
  person: PersonSummary;
  onSelect: (person: PersonSummary) => void;
  action?: ReactNode; // satırın sağındaki düğme (örn. "Takibi bırak"); verilirse satırın kendisi yerine sol kısmı profili açar
};

// Listelerde ve aramada görünen kişi satırı; dokununca profili açılır.
export function PersonRow({ person, onSelect, action }: Props) {
  const title = profileTitle(person);
  const content = (
    <>
      <Avatar avatarUrl={person.avatarUrl} fallbackLetter={title.replace("@", "").slice(0, 1).toUpperCase()} className="author-line__avatar" />
      <div className="people-row__text">
        <strong>{title}</strong>
        {person.displayName && <div className="muted">@{person.nick}</div>}
      </div>
    </>
  );

  if (!action) return <button type="button" className="people-row" onClick={() => onSelect(person)}>{content}</button>;

  return (
    <div className="people-row">
      <button type="button" className="people-row__main" onClick={() => onSelect(person)}>{content}</button>
      {action}
    </div>
  );
}
