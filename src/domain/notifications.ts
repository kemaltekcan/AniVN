import { excerpt } from "./format";
import type { AppNotification, NotificationKind } from "./types";

const DETAIL_PREVIEW_LENGTH = 60;

// "<kişi> ..." cümlesinin devamı.
const ACTION_TEXTS: Record<NotificationKind, string> = {
  follow: "seni takip etmeye başladı",
  post_like: "gönderini beğendi",
  post_comment: "gönderine yorum yaptı",
  review_like: "incelemeni beğendi",
  review_comment: "incelemene yorum yaptı",
};

export function notificationAction(notification: Pick<AppNotification, "kind">): string {
  return ACTION_TEXTS[notification.kind];
}

/** Bildirimin altında görünen ek satır: gönderinin metni ya da incelenen eserin adı. Yoksa boş. */
export function notificationDetail(notification: Pick<AppNotification, "kind" | "postText" | "workTitle">): string {
  if (notification.kind === "post_like" || notification.kind === "post_comment") {
    return notification.postText ? `“${excerpt(notification.postText, DETAIL_PREVIEW_LENGTH)}”` : "";
  }
  if (notification.kind === "review_like" || notification.kind === "review_comment") return notification.workTitle;
  return "";
}

/** En yeni bildirimin zamanı; hiç yoksa 0. Okundu işaretinde buraya kadar gördük deriz. */
export function newestNotificationTime(notifications: AppNotification[]): number {
  return notifications.reduce((newest, notification) => Math.max(newest, notification.createdAt), 0);
}

/**
 * Bu ekran açıkken okunmamış olarak gelen bildirimlerin kimliklerini biriktirir.
 * Okundu işaretlenince sunucu artık "okunmamış" demez, ama satır ekran kapanana kadar vurgulu kalır.
 */
export function mergeUnreadIds(knownIds: string[], notifications: AppNotification[]): string[] {
  const merged = new Set(knownIds);
  for (const notification of notifications) {
    if (notification.isUnread) merged.add(notification.id);
  }
  return [...merged];
}
