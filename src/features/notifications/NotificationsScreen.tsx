import { LoadStatusNotice } from "../../components/LoadStatusNotice";
import { useProfileNavigation } from "../navigation/useProfileNavigation";
import { NotificationRow } from "./NotificationRow";
import { useNotifications } from "./useNotifications";
import { ArrowLeftIcon } from "../../components/ui/icons";

type Props = {
  onBack: () => void;
  onSeen: () => void; // bildirimler okundu işaretlenince çağrılır
};

// Bildirim kutusu: takip, beğeni ve yorumlar. Açılınca bildirimler okundu işaretlenir.
export function NotificationsScreen({ onBack, onSeen }: Props) {
  const { openProfile } = useProfileNavigation();
  const { status, notifications, highlightedIds, reload } = useNotifications(onSeen);

  return (
    <>
      <div className="screen-header">
        <button type="button" className="round-button" onClick={onBack} aria-label="Geri"><ArrowLeftIcon /></button>
        <strong>Bildirimler</strong>
        <span className="screen-header__spacer" />
      </div>

      <LoadStatusNotice status={status} loadingMessage="Bildirimler yükleniyor…" failedMessage="Bildirimler yüklenemedi." onRetry={reload} />
      {status === "ready" && notifications.length === 0 && <p className="muted">Henüz bildirim yok.</p>}
      {status === "ready" && notifications.map((notification) => (
        <NotificationRow
          key={notification.id}
          notification={notification}
          isHighlighted={highlightedIds.includes(notification.id)}
          onSelect={(selected) => openProfile(selected.actor.id)}
        />
      ))}
    </>
  );
}
