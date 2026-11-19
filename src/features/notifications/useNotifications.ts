import { useCallback, useEffect, useRef, useState } from "react";
import { mergeUnreadIds, newestNotificationTime } from "../../domain/notifications";
import type { AppNotification } from "../../domain/types";
import type { LoadStatus } from "../../lib/loadStatus";
import { usePolling } from "../../lib/usePolling";
import { fetchNotifications, markNotificationsSeen } from "./notificationsService";

const NOTIFICATION_POLL_INTERVAL_MS = 15000;

type NotificationsState = {
  status: LoadStatus;
  notifications: AppNotification[];
  highlightedIds: string[]; // bu ekran açıkken okunmamış gelenler; satırları vurgulu gösterilir
};

export type NotificationList = NotificationsState & {
  reload: () => void; // yükleme başarısız olursa tekrar dener
};

/**
 * Bildirim kutusu: ekran açılınca yüklenir, açık kaldığı sürece kısa aralıklarla yenilenir.
 * Okunmamış bildirim görününce hepsi okundu işaretlenir; onSeen bunun ardından çağrılır (çan rozetini yenilemek için).
 */
export function useNotifications(onSeen: () => void): NotificationList {
  const [state, setState] = useState<NotificationsState>({ status: "loading", notifications: [], highlightedIds: [] });
  const [loadAttempt, setLoadAttempt] = useState(0);
  const markedUpToRef = useRef(0); // okundu işaretlenen en yeni bildirimin zamanı

  const markSeenIfNeeded = useCallback((notifications: AppNotification[]) => {
    if (!notifications.some((notification) => notification.isUnread)) return;
    const newestTime = newestNotificationTime(notifications);
    const previouslyMarkedTime = markedUpToRef.current;
    if (newestTime <= previouslyMarkedTime) return;

    markedUpToRef.current = newestTime;
    markNotificationsSeen(newestTime).then((markError) => {
      if (markError) markedUpToRef.current = previouslyMarkedTime; // başarısız oldu; bir sonraki yenilemede tekrar denenir
      else onSeen();
    });
  }, [onSeen]);

  useEffect(() => {
    let isCancelled = false;
    fetchNotifications().then((result) => {
      if (isCancelled) return;
      if (result.error !== null) return setState((current) => ({ ...current, status: "failed" }));
      const notifications = result.data;
      setState((current) => ({ status: "ready", notifications, highlightedIds: mergeUnreadIds(current.highlightedIds, notifications) }));
      markSeenIfNeeded(notifications);
    });
    return () => { isCancelled = true; };
  }, [loadAttempt, markSeenIfNeeded]);

  // Yenileme başarısız olursa ekran olduğu gibi kalır.
  usePolling(async () => {
    const result = await fetchNotifications();
    if (result.error !== null) return;
    const notifications = result.data;
    setState((current) => ({ status: "ready", notifications, highlightedIds: mergeUnreadIds(current.highlightedIds, notifications) }));
    markSeenIfNeeded(notifications);
  }, NOTIFICATION_POLL_INTERVAL_MS);

  function reload() {
    setState((current) => ({ ...current, status: "loading" }));
    setLoadAttempt(loadAttempt + 1);
  }

  return { ...state, reload };
}
