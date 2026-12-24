import { useState } from "react";
import { LoadStatusNotice } from "../../components/LoadStatusNotice";
import { BellIcon, FilterIcon } from "../../components/ui/icons";
import { WorkLabel } from "../../components/WorkLabel";
import { FEED_LIMIT } from "../../domain/feed";
import { formatUnreadCount } from "../../domain/format";
import type { Work } from "../../domain/types";
import { NotificationsScreen } from "../notifications/NotificationsScreen";
import { useUnreadNotificationCount } from "../notifications/useUnreadNotificationCount";
import { PostCard } from "../posts/PostCard";
import { WorkPickerDialog } from "../works/WorkPickerDialog";
import { FeedReviewCard } from "./FeedReviewCard";
import { useFeed } from "./useFeed";

export function FeedScreen() {
  const [selectedWork, setSelectedWork] = useState<Work | null>(null); // seçiliyse sadece bu eserle ilgili paylaşımlar gelir
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const { status, items, reload } = useFeed(selectedWork?.id ?? null);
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

      <div className="card work-filter">
        {selectedWork ? (
          <>
            <WorkLabel work={selectedWork} />
            <span className="work-filter__actions">
              <button type="button" className="link-button" onClick={() => setIsPickerOpen(true)}>Değiştir</button>
              <button type="button" className="link-button" onClick={() => setSelectedWork(null)}>Filtreyi kaldır</button>
            </span>
          </>
        ) : (
          <button type="button" className="btn btn--wide" onClick={() => setIsPickerOpen(true)}><FilterIcon size="1em" className="icon--inline" /> Esere göre filtrele</button>
        )}
      </div>
      <p className="muted">
        {selectedWork ? "Bu eserle ilgili incelemeler ve gönderiler, en yeni başta." : `Son ${FEED_LIMIT} paylaşım, en yeni başta.`}
      </p>

      <LoadStatusNotice status={status} loadingMessage="Paylaşımlar yükleniyor…" failedMessage="Paylaşımlar yüklenemedi." onRetry={reload} />
      {status === "ready" && items.length === 0 && (
        <p className="muted">{selectedWork ? "Bu eserle ilgili henüz paylaşım yok." : "Henüz paylaşım yok. Profilinden ilk gönderini paylaş."}</p>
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
