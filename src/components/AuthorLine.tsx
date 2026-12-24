import type { ReactNode } from "react";
import { formatTimestamp } from "../domain/format";
import { profileTitle } from "../domain/profile";
import type { PersonSummary } from "../domain/types";
import { useProfileNavigation } from "../features/navigation/useProfileNavigation";
import { Avatar } from "./ui/Avatar";

type Props = {
  author: PersonSummary;
  timestamp: number;
  label?: string; // örn. "inceleme"
  action?: ReactNode; // sağ tarafta bir buton (silme, düzenleme)
};

type ProfileLinkProps = { personId: string; className: string; ariaLabel?: string; children: ReactNode };

// Dokununca kişinin profilini açar. Kişi bilinmiyorsa (kimliği boşsa) bağlantı olmadan düz içerik gösterir.
function ProfileLink({ personId, className, ariaLabel, children }: ProfileLinkProps) {
  const { openProfile } = useProfileNavigation();
  if (!personId) return <>{children}</>;
  return <button type="button" className={className} aria-label={ariaLabel} onClick={() => openProfile(personId)}>{children}</button>;
}

// Gönderi ya da incelemeyi paylaşan kişi. Sadece profil resmi, ad ve nick dokununca profili açar;
// zaman bilgisi ve satırın boş kısmı tıklanmaz.
export function AuthorLine({ author, timestamp, label, action }: Props) {
  const title = profileTitle(author);
  const showNick = Boolean(author.displayName && author.nick);

  return (
    <div className="author-line">
      <ProfileLink personId={author.id} className="author-line__avatar-button" ariaLabel={`${title} profilini aç`}>
        <Avatar avatarUrl={author.avatarUrl} fallbackLetter={title.replace("@", "").slice(0, 1).toUpperCase()} className="author-line__avatar" />
      </ProfileLink>
      <div className="author-line__text">
        <div>
          <ProfileLink personId={author.id} className="author-line__name"><strong>{title}</strong></ProfileLink>
        </div>
        <div className="muted">
          {showNick && <><ProfileLink personId={author.id} className="author-line__name">@{author.nick}</ProfileLink>{" · "}</>}
          {formatTimestamp(timestamp)}{label ? ` · ${label}` : ""}
        </div>
      </div>
      {action}
    </div>
  );
}
