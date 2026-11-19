import type { BanDuration, ContentKind, UserModerationStatus, WritingBan } from "../../domain/moderation";
import { supabase } from "../../lib/supabaseClient";
import { failed, succeeded } from "../../lib/serviceResult";
import type { ServiceResult } from "../../lib/serviceResult";
import { mapBanRow, mapUserStatusRow } from "./moderationRows";
import type { BanRow, UserStatusRow } from "./moderationRows";

// Veritabanı fonksiyonlarının fırlattığı hata metinleri ve kullanıcıya gösterilecek karşılıkları.
const MODERATION_ERROR_TEXTS: Record<string, string> = {
  not_moderator: "Bu işlem için moderatör yetkin yok.",
  invalid_reason: "Sebep 5 ile 300 karakter arasında olmalı.",
  nothing_selected: "En az bir işlem seç.",
  conflicting_options: "Yasak koymak ve kaldırmak aynı anda seçilemez.",
  target_not_found: "İçerik ya da kişi bulunamadı; zaten silinmiş olabilir.",
  own_content: "Kendine moderasyon uygulayamazsın.",
  target_is_moderator: "Başka bir moderatöre işlem uygulanamaz.",
  not_banned: "Bu kişinin zaten yazma yasağı yok.",
};

function describeModerationError(message: string): string {
  return MODERATION_ERROR_TEXTS[message] ?? "İşlem uygulanamadı. Tekrar dene.";
}

/** Giriş yapan kişi moderatör mü? Gerçek kontrol her işlemde sunucuda yapılır; bu sadece düğmeleri göstermek içindir. */
export async function fetchIsModerator(): Promise<ServiceResult<boolean>> {
  const { data, error } = await supabase.rpc("is_moderator");
  if (error) return failed("Moderatör durumu yüklenemedi.");
  return succeeded(data === true);
}

/** Kendi yazma yasağım; yasak yoksa boş döner. */
export async function fetchMyBan(): Promise<ServiceResult<WritingBan | null>> {
  const { data, error } = await supabase.rpc("my_ban_status");
  if (error) return failed("Yasak durumu yüklenemedi.");
  const rows = data as unknown as BanRow[];
  return succeeded(rows.length > 0 ? mapBanRow(rows[0]) : null);
}

/** Moderatörün bir kişi hakkında gördüğü durum (moderatör mü, yasaklı mı). */
export async function fetchUserModerationStatus(userId: string): Promise<ServiceResult<UserModerationStatus>> {
  const { data, error } = await supabase.rpc("moderation_user_status", { p_user_id: userId });
  if (error) return failed(describeModerationError(error.message));
  const rows = data as unknown as UserStatusRow[];
  return rows.length > 0 ? succeeded(mapUserStatusRow(rows[0])) : failed("Kişi bulunamadı.");
}

export type ContentModeration = {
  kind: ContentKind;
  targetId: string;
  deleteContent: boolean;
  banDuration: BanDuration | null;
  reason: string;
};

/** İçeriği siler ve/veya yazarını yasaklar (tek işlemde). Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function moderateContent(input: ContentModeration): Promise<string | null> {
  const { error } = await supabase.rpc("moderate_content", {
    p_target_kind: input.kind,
    p_target_id: input.targetId,
    p_delete_content: input.deleteContent,
    p_ban_duration: input.banDuration,
    p_reason: input.reason,
  });
  return error ? describeModerationError(error.message) : null;
}

export type UserModeration = {
  userId: string;
  clearBio: boolean;
  clearAvatar: boolean;
  banDuration: BanDuration | null;
  liftBan: boolean;
  reason: string;
};

/** Kişinin biyografisini/fotoğrafını temizler, yasak koyar ya da kaldırır. Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function moderateUser(input: UserModeration): Promise<string | null> {
  const { error } = await supabase.rpc("moderate_user", {
    p_user_id: input.userId,
    p_clear_bio: input.clearBio,
    p_clear_avatar: input.clearAvatar,
    p_ban_duration: input.banDuration,
    p_lift_ban: input.liftBan,
    p_reason: input.reason,
  });
  return error ? describeModerationError(error.message) : null;
}
