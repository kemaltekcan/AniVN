import { useState } from "react";
import { LoadStatusNotice } from "../../components/LoadStatusNotice";
import { entriesWithReview, favoriteEntries } from "../../domain/library";
import { offerAvailability } from "../../domain/relationships";
import { toPerson } from "../../domain/profile";
import { BlockButton } from "../blocks/BlockButton";
import { MessageButton } from "../messages/MessageButton";
import { ModerationButton } from "../moderation/ModerationButton";
import { useProfileNavigation } from "../navigation/useProfileNavigation";
import { PostCard } from "../posts/PostCard";
import { ReportButton } from "../reports/ReportButton";
import { OfferButton } from "../relationships/OfferButton";
import { RelationshipsPanel } from "../relationships/RelationshipsPanel";
import { useRelationships } from "../relationships/useRelationships";
import { useRelationshipStatus } from "../relationships/useRelationshipStatus";
import { ReviewList } from "../reviews/ReviewList";
import { FavoriteList } from "./FavoriteList";
import { FollowButton } from "./FollowButton";
import { PeopleDialog } from "./PeopleDialog";
import type { PeopleListKind } from "./PeopleDialog";
import { ProfileHeader } from "./ProfileHeader";
import { ProfileTabs } from "./ProfileTabs";
import { Showcase } from "./Showcase";
import type { ProfileTabId } from "./ProfileTabs";
import { useFollowLists } from "./useFollowLists";
import { usePublicProfile } from "./usePublicProfile";
import { useAppState } from "../../state/useAppState";
import { ArrowLeftIcon } from "../../components/ui/icons";

type Props = {
  userId: string; // profiline bakılan kişi
  onBack: () => void;
};

// Başka bir kullanıcının profili: sadece okunur, takip düğmesi var.
export function PublicProfileScreen({ userId, onBack }: Props) {
  const content = usePublicProfile(userId);
  const { userId: viewerId } = useAppState();
  const followLists = useFollowLists(userId);
  const relationships = useRelationships(userId);
  const relationshipStatus = useRelationshipStatus(userId);
  const { openProfile } = useProfileNavigation();
  const [activeTab, setActiveTab] = useState<ProfileTabId>("posts");
  const [openPeopleList, setOpenPeopleList] = useState<PeopleListKind | null>(null);

  const backButton = <button type="button" className="link-button" onClick={onBack}><ArrowLeftIcon size="1em" className="icon--inline" /> Geri</button>;
  const { profile } = content;
  if (content.status !== "ready" || !profile) {
    return (
      <section>
        {backButton}
        <LoadStatusNotice status={content.status} loadingMessage="Profil yükleniyor…" failedMessage="Profil yüklenemedi." onRetry={content.reload} />
      </section>
    );
  }

  const reviewedEntries = entriesWithReview(content.entries);
  const person = toPerson(userId, profile);

  return (
    <section>
      {backButton}
      <ProfileHeader
        profile={profile}
        postCount={content.posts.length}
        followingCount={followLists.followingCount}
        followerCount={followLists.followerCount}
        actions={
          <>
            <ModerationButton kind="user" targetId={userId} ownerId={userId} subject="Bu kişiyle" onApplied={content.reload} />
            <ReportButton kind="user" targetId={userId} ownerId={userId} subject="Bu kişiyi" />
            <BlockButton person={toPerson(userId, profile)} onBlocked={onBack} />
          </>
        }
        onOpenFollowing={() => setOpenPeopleList("following")}
        onOpenFollowers={() => setOpenPeopleList("followers")}
        relationAction={<OfferButton person={person} status={relationshipStatus.data} onChanged={relationshipStatus.reload} />}
      />
      <p>{profile.bio || <span className="muted">Henüz biyografi yok.</span>}</p>
      <div className="profile-actions">
        <FollowButton
          targetUserId={userId}
          onChanged={() => {
            followLists.reload();
            relationshipStatus.reload(); // takip değişince "İstek gönder" düğmesi ve ilişki durumu güncellenir
            relationships.reload();
          }}
        />
        <MessageButton person={person} />
      </div>
      {relationshipStatus.data && offerAvailability(relationshipStatus.data) === "need_mutual_follow" && (
        <p className="muted">İstek göndermek için birbirinizi takip etmeniz gerekir.</p>
      )}
      {relationshipStatus.data && offerAvailability(relationshipStatus.data) === "offer_received" && (
        <p className="muted">Bu kişi sana istek gönderdi. Kendi profilindeki İstekler bölümünden yanıtlayabilirsin.</p>
      )}

      <Showcase entries={content.entries} />

      <ProfileTabs
        activeTab={activeTab}
        counts={{ posts: content.posts.length, reviews: reviewedEntries.length, favorites: content.entries.length, relationships: relationships.relationships.length }}
        onChange={setActiveTab}
      />

      {activeTab === "posts" && (content.posts.length === 0
        ? <p className="muted">Henüz gönderi yok.</p>
        : content.posts.map((post) => <PostCard key={post.id} post={post} />))}
      {activeTab === "reviews" && <ReviewList entries={reviewedEntries} author={toPerson(userId, profile)} emptyMessage="Henüz inceleme yok." />}
      {activeTab === "favorites" && <FavoriteList entries={favoriteEntries(content.entries)} emptyMessage="Henüz eser eklememiş." />}
      {activeTab === "relationships" && (
        <RelationshipsPanel
          relationships={relationships.relationships}
          status={relationships.status}
          viewerId={viewerId}
          isOwnProfile={false}
          onOpenProfile={openProfile}
          onRetry={relationships.reload}
          onChanged={relationships.reload}
        />
      )}
      {openPeopleList && (
        <PeopleDialog
          kind={openPeopleList}
          people={openPeopleList === "following" ? followLists.following : followLists.followers}
          status={followLists.status}
          isOwnProfile={false}
          onSelectPerson={(person) => {
            setOpenPeopleList(null);
            openProfile(person.id);
          }}
          onRetry={followLists.reload}
          onClose={() => setOpenPeopleList(null)}
        />
      )}
    </section>
  );
}
