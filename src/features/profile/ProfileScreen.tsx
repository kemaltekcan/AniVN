import { useState } from "react";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { MenuIcon, PencilIcon } from "../../components/ui/icons";
import { entriesWithReview } from "../../domain/library";
import { profileTitle } from "../../domain/profile";
import type { PersonSummary } from "../../domain/types";
import { useAppState } from "../../state/useAppState";
import { useLibrary } from "../library/useLibrary";
import { useProfileNavigation } from "../navigation/useProfileNavigation";
import { signOut } from "../auth/authService";
import { ChangePasswordDialog } from "../auth/ChangePasswordDialog";
import { ReportsDialog } from "../moderation/ReportsDialog";
import { BlockedUsersDialog } from "../blocks/BlockedUsersDialog";
import { removeFollower, unfollowPerson } from "../people/peopleService";
import { OffersButton } from "../relationships/OffersButton";
import { OffersDialog } from "../relationships/OffersDialog";
import { RelationshipsPanel } from "../relationships/RelationshipsPanel";
import { useRelationships } from "../relationships/useRelationships";
import { useUnseenOfferCount } from "../relationships/useUnseenOfferCount";
import { updateProfile } from "./profileService";
import { useFollowLists } from "./useFollowLists";
import { PostsPanel } from "../posts/PostsPanel";
import { usePosts } from "../posts/usePosts";
import { ReviewEditorDialog } from "../reviews/ReviewEditorDialog";
import { ReviewsPanel } from "../reviews/ReviewsPanel";
import { EditProfileForm } from "./EditProfileForm";
import { GenderPrompt } from "./GenderPrompt";
import { FavoritesPanel } from "./FavoritesPanel";
import { MenuDialog } from "./MenuDialog";
import { PeopleDialog } from "./PeopleDialog";
import type { PeopleListKind } from "./PeopleDialog";
import { ProfileHeader } from "./ProfileHeader";
import { ProfileTabs } from "./ProfileTabs";
import { Showcase } from "./Showcase";
import { ShowcaseDialog } from "./ShowcaseDialog";
import type { ProfileTabId } from "./ProfileTabs";

export function ProfileScreen() {
  const { state, dispatch, userId } = useAppState();
  const { entries, saveReview, saveShowcase } = useLibrary();
  const { posts } = usePosts();
  const followLists = useFollowLists(userId);
  const relationships = useRelationships(userId);
  const { unseenCount, refreshUnseenCount } = useUnseenOfferCount();
  const { openProfile } = useProfileNavigation();
  const [isShowcaseOpen, setIsShowcaseOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTabId>("posts");
  const [isOffersOpen, setIsOffersOpen] = useState(false);
  const [personToRemove, setPersonToRemove] = useState<{ kind: PeopleListKind; person: PersonSummary } | null>(null);
  const [followActionError, setFollowActionError] = useState<string | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isBlockedUsersOpen, setIsBlockedUsersOpen] = useState(false);
  const [isChangePasswordOpen, setIsChangePasswordOpen] = useState(false);
  const [isReportsOpen, setIsReportsOpen] = useState(false);
  const [openPeopleList, setOpenPeopleList] = useState<PeopleListKind | null>(null);
  const [entryIdBeingReviewed, setEntryIdBeingReviewed] = useState<string | null>(null);

  if (isEditing) {
    return (
      <EditProfileForm
        profile={state.profile}
        onCancel={() => setIsEditing(false)}
        onSave={async (profile) => {
          const saveError = await updateProfile(userId, profile);
          if (saveError) return saveError;
          dispatch({ type: "profileSaved", profile });
          setIsEditing(false);
          return null;
        }}
      />
    );
  }

  const reviewedEntry = entries.find((entry) => entry.id === entryIdBeingReviewed);

  return (
    <section>
      <ProfileHeader
        profile={state.profile}
        postCount={posts.length}
        followingCount={followLists.followingCount}
        followerCount={followLists.followerCount}
        actions={
          <>
            <button type="button" className="icon-button" onClick={() => setIsMenuOpen(true)} aria-label="Menü"><MenuIcon /></button>
            <button type="button" className="round-button round-button--light" onClick={() => setIsEditing(true)} aria-label="Profili düzenle"><PencilIcon /></button>
          </>
        }
        onChooseNick={() => setIsEditing(true)}
        onOpenFollowing={() => setOpenPeopleList("following")}
        onOpenFollowers={() => setOpenPeopleList("followers")}
        relationAction={<OffersButton unseenCount={unseenCount} onClick={() => setIsOffersOpen(true)} />}
      />
      {state.profile.gender === null && (
        <GenderPrompt onChosen={(gender) => dispatch({ type: "profileSaved", profile: { ...state.profile, gender } })} />
      )}
      <p>{state.profile.bio || <span className="muted">Henüz biyografi yok.</span>}</p>

      <Showcase entries={entries} action={<button type="button" className="link-button" onClick={() => setIsShowcaseOpen(true)}>Düzenle</button>} />

      <ProfileTabs
        activeTab={activeTab}
        counts={{ posts: posts.length, reviews: entriesWithReview(entries).length, favorites: entries.length, relationships: relationships.relationships.length }}
        onChange={setActiveTab}
      />

      {activeTab === "posts" && <PostsPanel />}
      {activeTab === "reviews" && <ReviewsPanel onEditReview={setEntryIdBeingReviewed} />}
      {activeTab === "favorites" && <FavoritesPanel onEditReview={setEntryIdBeingReviewed} />}
      {activeTab === "relationships" && (
        <RelationshipsPanel
          relationships={relationships.relationships}
          status={relationships.status}
          viewerId={userId}
          isOwnProfile
          onOpenProfile={openProfile}
          onRetry={relationships.reload}
          onChanged={relationships.reload}
        />
      )}

      {isShowcaseOpen && <ShowcaseDialog entries={entries} onSave={saveShowcase} onClose={() => setIsShowcaseOpen(false)} />}
      {isOffersOpen && (
        <OffersDialog
          onAccepted={relationships.reload}
          onClose={() => {
            setIsOffersOpen(false);
            void refreshUnseenCount(); // geri dönünce kırmızı sayı güncellenir
          }}
        />
      )}
      {isMenuOpen && (
        <MenuDialog
          onOpenBlockedUsers={() => {
            setIsMenuOpen(false);
            setIsBlockedUsersOpen(true);
          }}
          onOpenChangePassword={() => {
            setIsMenuOpen(false);
            setIsChangePasswordOpen(true);
          }}
          onOpenReports={() => {
            setIsMenuOpen(false);
            setIsReportsOpen(true);
          }}
          onSignOut={signOut}
          onClose={() => setIsMenuOpen(false)}
        />
      )}
      {isBlockedUsersOpen && <BlockedUsersDialog onClose={() => setIsBlockedUsersOpen(false)} />}
      {isReportsOpen && <ReportsDialog onClose={() => setIsReportsOpen(false)} />}
      {isChangePasswordOpen && <ChangePasswordDialog onClose={() => setIsChangePasswordOpen(false)} />}
      {openPeopleList && !personToRemove && (
        <PeopleDialog
          kind={openPeopleList}
          people={openPeopleList === "following" ? followLists.following : followLists.followers}
          status={followLists.status}
          isOwnProfile
          actionError={followActionError}
          onRemovePerson={(person) => {
            setFollowActionError(null);
            setPersonToRemove({ kind: openPeopleList, person });
          }}
          onSelectPerson={(person) => {
            setOpenPeopleList(null);
            openProfile(person.id);
          }}
          onRetry={followLists.reload}
          onClose={() => setOpenPeopleList(null)}
        />
      )}
      {personToRemove && (
        <ConfirmDialog
          message={personToRemove.kind === "following" ? "Takibi bırakmak istediğine emin misin?" : "Takipçiyi çıkarmak istediğine emin misin?"}
          detail={personToRemove.kind === "following"
            ? `${profileTitle(personToRemove.person)} takip ettiklerinden çıkarılır. Aranızda bir ilişki varsa o da sona erer.`
            : `${profileTitle(personToRemove.person)} artık seni takip etmez. Aranızda bir ilişki varsa o da sona erer.`}
          cancelLabel="Vazgeç"
          confirmLabel={personToRemove.kind === "following" ? "Evet, bırak" : "Evet, çıkar"}
          onCancel={() => setPersonToRemove(null)}
          onConfirm={async () => {
            const { kind, person } = personToRemove;
            setPersonToRemove(null);
            const actionError = kind === "following" ? await unfollowPerson(userId, person.id) : await removeFollower(userId, person.id);
            setFollowActionError(actionError);
            followLists.reload();
            relationships.reload();
          }}
        />
      )}
      {reviewedEntry && (
        <ReviewEditorDialog
          entry={reviewedEntry}
          onCancel={() => setEntryIdBeingReviewed(null)}
          onSave={async (review, stars) => {
            const saveError = await saveReview(reviewedEntry.id, review, stars);
            if (saveError) return saveError;
            setEntryIdBeingReviewed(null);
            return null;
          }}
        />
      )}
    </section>
  );
}
