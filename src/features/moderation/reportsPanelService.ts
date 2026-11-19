import type { ReportGroup, ReportGroupKind } from "../../domain/reportsPanel";
import { failed, succeeded } from "../../lib/serviceResult";
import type { ServiceResult } from "../../lib/serviceResult";
import { supabase } from "../../lib/supabaseClient";
import { mapReportGroupRow } from "./reportsPanelRows";
import type { ReportGroupRow } from "./reportsPanelRows";

/** Şikayetleri içerik başına toplanmış getirir (moderatör olmayan çağıramaz). isResolved: çözülenler mi bekleyenler mi. */
export async function fetchReportGroups(isResolved: boolean): Promise<ServiceResult<ReportGroup[]>> {
  const { data, error } = await supabase.rpc("moderation_report_groups", { p_resolved: isResolved });
  if (error) return failed("Şikayetler yüklenemedi.");
  return succeeded((data as unknown as ReportGroupRow[]).map(mapReportGroupRow));
}

/** Bir içeriğin şikayetlerini çözüldü işaretler ya da yeniden açar. Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function setReportsResolved(kind: ReportGroupKind, targetId: string, isResolved: boolean): Promise<string | null> {
  const { error } = await supabase.rpc("set_reports_resolved", { p_target_kind: kind, p_target_id: targetId, p_is_resolved: isResolved });
  if (!error) return null;
  return error.message === "reports_not_found" ? "Bu şikayetler zaten güncellenmiş. Listeyi yenile." : "İşlem uygulanamadı. Tekrar dene.";
}

/** Bekleyen şikayeti olan içerik sayısı (menüdeki sayı için). */
export async function fetchPendingReportCount(): Promise<ServiceResult<number>> {
  const { data, error } = await supabase.rpc("moderation_pending_report_count");
  if (error) return failed("Şikayet sayısı yüklenemedi.");
  return succeeded(data as number);
}
