import { usePolledCount } from "../../lib/usePolledCount";
import { fetchUnreadMessageCount } from "./messagesService";

const UNREAD_POLL_INTERVAL_MS = 30000;

export type UnreadMessageCount = {
  unreadCount: number;
  /** Okunmamış sayısını hemen yeniler (örn. bir sohbet okundu işaretlenince). */
  refreshUnreadCount: () => Promise<void>;
};

/** Alt menüdeki Mesajlar rozeti için okunmamış mesaj sayısı; uygulama açık kaldığı sürece yenilenir. */
export function useUnreadMessageCount(): UnreadMessageCount {
  const { count, refresh } = usePolledCount(fetchUnreadMessageCount, UNREAD_POLL_INTERVAL_MS);
  return { unreadCount: count, refreshUnreadCount: refresh };
}
