import { useState } from "react";
import { GenderMark } from "../../components/GenderMark";
import { Avatar } from "../../components/ui/Avatar";
import { describeSharedCount, hiddenSharedCount } from "../../domain/suggestions";
import type { SuggestedPerson } from "../../domain/suggestions";
import { profileTitle } from "../../domain/profile";
import { useProfileNavigation } from "../navigation/useProfileNavigation";
import { followPerson } from "../people/peopleService";

type Props = {
  suggestion: SuggestedPerson;
  onFollowed: (personId: string) => void; // takip edilince kart listeden kalkar
};

// Önerilen kişi kartı: profil fotoğrafı, ad, nick, cinsiyet, ortak eserler ve Takip et düğmesi. Mesaj düğmesi yoktur.
export function SuggestedPersonCard({ suggestion, onFollowed }: Props) {
  const { person, gender, sharedWorks } = suggestion;
  const { openProfile } = useProfileNavigation();
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const title = profileTitle(person);
  const hiddenCount = hiddenSharedCount(suggestion);

  async function follow() {
    setIsBusy(true);
    setError(null);
    const followError = await followPerson(person.id);
    setIsBusy(false);
    if (followError) return setError(followError);
    onFollowed(person.id);
  }

  return (
    <div className="card suggestion-card">
      <button type="button" className="suggestion-card__main" onClick={() => openProfile(person.id)}>
        <Avatar avatarUrl={person.avatarUrl} fallbackLetter={title.replace("@", "").slice(0, 1).toUpperCase()} className="author-line__avatar" />
        <div className="people-row__text">
          <strong>{title}</strong>
          {gender && <> <GenderMark gender={gender} /></>}
          {person.displayName && <div className="muted">@{person.nick}</div>}
        </div>
      </button>

      <div>
        <p className="muted">{describeSharedCount(suggestion.sharedCount)}</p>
        {sharedWorks.length > 0 && (
          <ul className="suggestion-card__works">
            {sharedWorks.map((work) => <li key={work.id}>{work.title}</li>)}
          </ul>
        )}
        {hiddenCount > 0 && <p className="muted">+{hiddenCount} eser daha</p>}
      </div>

      <button type="button" className="btn btn--primary btn--small" disabled={isBusy} onClick={follow}>
        {isBusy ? "Takip ediliyor…" : "Takip et"}
      </button>
      {error && <p role="alert" className="error">{error}</p>}
    </div>
  );
}
