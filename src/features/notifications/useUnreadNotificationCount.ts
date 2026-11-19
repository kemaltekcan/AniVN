import { usePolledCount } from "../../lib/usePolledCount";
import { fetchUnreadNotificationCount } from "./notificationsService";

const UNREAD_POLL_INTERVAL_MS = 30000;

export type UnreadNotificationCount = {
  unreadCount: number;
  /** Okunmamış sayısını hemen yeniler (örn. bildirimler görülünce). */
  refreshUnreadCount: () => Promise<void>;
};

/** Keşfet'teki çan rozeti için okunmamış bildirim sayısı. */
export function useUnreadNotificationCount(): UnreadNotificationCount {
  const { count, refresh } = usePolledCount(fetchUnreadNotificationCount, UNREAD_POLL_INTERVAL_MS);
  return { unreadCount: count, refreshUnreadCount: refresh };
}
