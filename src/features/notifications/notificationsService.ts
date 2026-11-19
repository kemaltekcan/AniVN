import type { AppNotification } from "../../domain/types";
import { supabase } from "../../lib/supabaseClient";
import { failed, succeeded } from "../../lib/serviceResult";
import type { ServiceResult } from "../../lib/serviceResult";
import { mapNotificationRow } from "./notificationRows";
import type { NotificationRow } from "./notificationRows";

/** En yeni 30 bildirim, en yenisi üstte (sunucu 30'dan eskisini saklamaz). */
export async function fetchNotifications(): Promise<ServiceResult<AppNotification[]>> {
  const { data, error } = await supabase.rpc("my_notifications");
  if (error) return failed("Bildirimler yüklenemedi.");
  return succeeded((data as unknown as NotificationRow[]).map(mapNotificationRow));
}

export async function fetchUnreadNotificationCount(): Promise<ServiceResult<number>> {
  const { data, error } = await supabase.rpc("my_unread_notification_count");
  if (error) return failed("Okunmamış bildirim sayısı yüklenemedi.");
  return succeeded(Number(data));
}

/**
 * seenUntil (milisaniye) zamanına kadarki bildirimleri okundu işaretler. Veritabanı zamanları mikrosaniye
 * tuttuğu için bir milisaniye eklenir; yoksa gördüğümüz en yeni bildirim okunmamış kalırdı.
 * Hata varsa Türkçe mesajı, yoksa null döndürür.
 */
export async function markNotificationsSeen(seenUntil: number): Promise<string | null> {
  const { error } = await supabase.rpc("mark_notifications_seen", { p_seen_until: new Date(seenUntil + 1).toISOString() });
  return error ? "Bildirimler okundu işaretlenemedi." : null;
}
