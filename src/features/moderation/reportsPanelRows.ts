import type { ReportGroup, ReportGroupKind, ReportItem } from "../../domain/reportsPanel";

/** moderation_report_groups() içindeki tek bir şikayet. */
export type ReportItemRow = { reporter_nick: string; reason: string; details: string; created_at: string };

/** moderation_report_groups() satırı. */
export type ReportGroupRow = {
  target_kind: string;
  target_id: string;
  reported_user_id: string;
  reported_nick: string;
  report_count: number;
  last_reported_at: string;
  content_snapshot: string;
  target_exists: boolean;
  is_user_banned: boolean;
  report_items: ReportItemRow[];
};

function mapItemRow(row: ReportItemRow): ReportItem {
  return { reporterNick: row.reporter_nick, reason: row.reason, details: row.details, createdAt: Date.parse(row.created_at) };
}

export function mapReportGroupRow(row: ReportGroupRow): ReportGroup {
  return {
    targetKind: row.target_kind as ReportGroupKind,
    targetId: row.target_id,
    reportedUserId: row.reported_user_id,
    reportedNick: row.reported_nick,
    reportCount: row.report_count,
    lastReportedAt: Date.parse(row.last_reported_at),
    contentSnapshot: row.content_snapshot,
    targetExists: row.target_exists,
    isUserBanned: row.is_user_banned,
    items: row.report_items.map(mapItemRow),
  };
}
