import type { ReportReason, ReportTargetKind } from "../../domain/types";
import { supabase } from "../../lib/supabaseClient";

// Veritabanı fonksiyonunun fırlattığı hata metinleri ve kullanıcıya gösterilecek karşılıkları.
const ERROR_TEXTS: Record<string, string> = {
  already_reported: "Bunu zaten şikayet ettin.",
  target_not_found: "Şikayet edilecek içerik bulunamadı.",
  own_content: "Kendi içeriğini şikayet edemezsin.",
};

/** Şikayeti kaydeder. Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function reportContent(kind: ReportTargetKind, targetId: string, reason: ReportReason, details: string): Promise<string | null> {
  const { error } = await supabase.rpc("report_content", { p_target_kind: kind, p_target_id: targetId, p_reason: reason, p_details: details });
  if (!error) return null;
  return ERROR_TEXTS[error.message] ?? "Şikayet gönderilemedi. Tekrar dene.";
}
