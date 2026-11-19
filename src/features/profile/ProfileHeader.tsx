import type { ReactNode } from "react";
import { Avatar } from "../../components/ui/Avatar";
import { GenderMark } from "../../components/GenderMark";
import { profileTitle } from "../../domain/profile";
import type { Profile } from "../../domain/types";
import { StatBoxes } from "./StatBoxes";

type Props = {
  profile: Profile;
  postCount: number;
  followingCount: number;
  followerCount: number;
  actions?: ReactNode; // sağ üstteki düğmeler (kendi profilimizde menü ve düzenleme)
  onChooseNick?: () => void; // sadece nick'i henüz seçilmemiş kendi profilimizde verilir
  onOpenFollowing: () => void;
  onOpenFollowers: () => void;
  relationAction?: ReactNode; // StatBoxes'ın altındaki mavi düğme
};

export function ProfileHeader({ profile, postCount, followingCount, followerCount, actions, onChooseNick, onOpenFollowing, onOpenFollowers, relationAction }: Props) {
  const title = profileTitle(profile);
  const showNickBelowName = profile.displayName !== "" && profile.nick !== "";

  return (
    <header className="profile-header">
      <Avatar avatarUrl={profile.avatarUrl} fallbackLetter={title.replace("@", "").slice(0, 1).toUpperCase()} className="profile-header__avatar" />
      <div className="profile-header__info">
        <h1>{title}{profile.gender && <GenderMark gender={profile.gender} />}</h1>
        {showNickBelowName && <div className="muted">@{profile.nick}</div>}
        {profile.nick === "" && onChooseNick && <button type="button" className="link-button" onClick={onChooseNick}>Nick seç</button>}
        <StatBoxes
          postCount={postCount}
          followingCount={followingCount}
          followerCount={followerCount}
          onOpenFollowing={onOpenFollowing}
          onOpenFollowers={onOpenFollowers}
          relationAction={relationAction}
        />
      </div>
      {actions && <div className="profile-header__actions">{actions}</div>}
    </header>
  );
}
