import type { ReactNode } from "react";

type Props = {
  postCount: number;
  followingCount: number;
  followerCount: number;
  onOpenFollowing: () => void;
  onOpenFollowers: () => void;
  relationAction?: ReactNode; // altta sağdaki mavi düğme: kendi profilimizde "İstekler", başkasında "İstek gönder"
};

// Soldan sağa: gönderi, takipçi, takip.
export function StatBoxes({ postCount, followingCount, followerCount, onOpenFollowing, onOpenFollowers, relationAction }: Props) {
  return (
    <div className="stat-boxes">
      <div className="stat-boxes__item"><strong>{postCount}</strong>gönderi</div>
      <button type="button" className="stat-boxes__item" onClick={onOpenFollowers}><strong>{followerCount}</strong>takipçi</button>
      <button type="button" className="stat-boxes__item" onClick={onOpenFollowing}><strong>{followingCount}</strong>takip</button>
      {relationAction && <div className="stat-boxes__action">{relationAction}</div>}
    </div>
  );
}
