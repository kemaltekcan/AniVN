import { useState } from "react";
import { LoadStatusNotice } from "../../components/LoadStatusNotice";
import { BellIcon } from "../../components/ui/icons";
import { WorkLabel } from "../../components/WorkLabel";
import type { FeedRange } from "../../domain/feed";
import { formatUnreadCount } from "../../domain/format";
import type { Work } from "../../domain/types";
import { NotificationsScreen } from "../notifications/NotificationsScreen";
import { useUnreadNotificationCount } from "../notifications/useUnreadNotificationCount";
import { PostCard } from "../posts/PostCard";
import { WorkPickerDialog } from "../works/WorkPickerDialog";
import { FeedComposer } from "./FeedComposer";
import { FeedFilterBar } from "./FeedFilterBar";
import { FeedReviewCard } from "./FeedReviewCard";
import { useFeed } from "./useFeed";

export function FeedScreen() {
  const [selectedWork, setSelectedWork] = useState<Work | null>(null); // seçiliyse sadece bu eserle ilgili paylaşımlar gelir
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [range, setRange] = useState<FeedRange>("all");
  const [isFollowedOnly, setIsFollowedOnly] = useState(false);
  const { status, items, reload } = useFeed({ workId: selectedWork?.id ?? null, range, isFollowedOnly });
  const isFiltered = selectedWork !== null || range !== "all" || isFollowedOnly;
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const { unreadCount, refreshUnreadCount } = useUnreadNotificationCount();

  function closeNotifications() {
    setIsNotificationsOpen(false);
    refreshUnreadCount();
  }

  if (isNotificationsOpen) return <NotificationsScreen onBack={closeNotifications} onSeen={refreshUnreadCount} />;

  return (
    <>
      <div className="feed-header">
        <h1>Keşfet</h1>
        <button type="button" className="icon-button bell-button" onClick={() => setIsNotificationsOpen(true)} aria-label={unreadCount > 0 ? `Bildirimler, ${unreadCount} okunmamış` : "Bildirimler"}>
          <BellIcon />
          {unreadCount > 0 && <span className="unread-badge bell-button__badge">{formatUnreadCount(unreadCount)}</span>}
        </button>
      </div>

      <FeedComposer onPosted={reload} />
      <FeedFilterBar
        hasWork={selectedWork !== null}
        range={range}
        isFollowedOnly={isFollowedOnly}
        onPickWork={() => setIsPickerOpen(true)}
        onRangeChange={setRange}
        onFollowedOnlyChange={setIsFollowedOnly}
      />
      {selectedWork && (
        <div className="card work-filter">
          <WorkLabel work={selectedWork} />
          <button type="button" className="link-button" onClick={() => setSelectedWork(null)}>Filtreyi kaldır</button>
        </div>
      )}

      <LoadStatusNotice status={status} loadingMessage="Paylaşımlar yükleniyor…" failedMessage="Paylaşımlar yüklenemedi." onRetry={reload} />
      {status === "ready" && items.length === 0 && (
        <p className="muted">{isFiltered ? "Bu filtreyle paylaşım yok." : "Henüz paylaşım yok. Profilinden ilk gönderini paylaş."}</p>
      )}
      {items.map((item) =>
        item.kind === "post"
          ? <PostCard key={`post-${item.post.id}`} post={item.post} />
          : <FeedReviewCard key={`review-${item.review.entry.id}`} review={item.review} />,
      )}

      {isPickerOpen && (
        <WorkPickerDialog
          onSelect={(work) => {
            setSelectedWork(work);
            setIsPickerOpen(false);
          }}
          onClose={() => setIsPickerOpen(false)}
        />
      )}
    </>
  );
}
