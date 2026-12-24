import { Avatar } from "../../components/ui/Avatar";
import { formatTimestamp } from "../../domain/format";
import { notificationAction, notificationDetail } from "../../domain/notifications";
import { profileTitle } from "../../domain/profile";
import type { AppNotification } from "../../domain/types";

type Props = {
  notification: AppNotification;
  isHighlighted: boolean; // okunmamış gelen bildirim
  onSelect: (notification: AppNotification) => void;
};

// Bildirim kutusundaki satır: kim, ne yaptı, ek bilgi ve ne kadar önce. Dokununca kişinin profili açılır.
export function NotificationRow({ notification, isHighlighted, onSelect }: Props) {
  const { actor } = notification;
  const title = profileTitle(actor);
  const detail = notificationDetail(notification);

  return (
    <button type="button" className={`notification-row ${isHighlighted ? "notification-row--unread" : ""}`} onClick={() => onSelect(notification)}>
      <Avatar avatarUrl={actor.avatarUrl} fallbackLetter={title.replace("@", "").slice(0, 1).toUpperCase()} className="author-line__avatar" />
      <div className="notification-row__text">
        <div><strong>{title}</strong> {notificationAction(notification)}</div>
        {detail && <div className="notification-row__detail muted">{detail}</div>}
        <div className="muted">{formatTimestamp(notification.createdAt)}</div>
      </div>
    </button>
  );
}
