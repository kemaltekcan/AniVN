import type { AppNotification, NotificationKind } from "../../domain/types";
import { mapPersonRow } from "../profile/personRows";

/** my_notifications() fonksiyonunun döndürdüğü satır. */
export type NotificationRow = {
  notification_id: string;
  kind: NotificationKind;
  created_at: string;
  is_unread: boolean;
  actor_id: string;
  actor_nick: string;
  actor_display_name: string | null;
  actor_avatar_path: string | null;
  post_body: string | null;
  work_title: string | null;
};

export function mapNotificationRow(row: NotificationRow): AppNotification {
  return {
    id: row.notification_id,
    kind: row.kind,
    createdAt: Date.parse(row.created_at),
    isUnread: row.is_unread,
    actor: mapPersonRow({ id: row.actor_id, nick: row.actor_nick, display_name: row.actor_display_name, avatar_path: row.actor_avatar_path }),
    postText: row.post_body ?? "",
    workTitle: row.work_title ?? "",
  };
}
