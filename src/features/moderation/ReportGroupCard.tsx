import { useState } from "react";
import { REPORT_KIND_LABELS, contentKindOf, reasonLabel, summarizeReasons } from "../../domain/reportsPanel";
import type { ReportGroup } from "../../domain/reportsPanel";

type Props = {
  group: ReportGroup;
  isResolvedList: boolean; // çözülenler sekmesi mi
  isBusy: boolean;
  onModerateContent: () => void;
  onModerateUser: () => void;
  onToggleResolved: () => void;
};

const formatTime = (timestamp: number) => new Date(timestamp).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" });

// Aynı içerik hakkındaki şikayetlerin tek kartı: kaç kişi, hangi sebepler, o anki metin, şikayet edenler ve işlem düğmeleri.
export function ReportGroupCard({ group, isResolvedList, isBusy, onModerateContent, onModerateUser, onToggleResolved }: Props) {
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const isUserReport = group.targetKind === "user";
  const canModerateContent = contentKindOf(group.targetKind) !== null && group.targetExists;

  return (
    <div className="report-card">
      <div>
        <strong>{REPORT_KIND_LABELS[group.targetKind]}</strong>
        <span className="tag tag--accent">{group.reportCount} şikayet</span>
        {group.isUserBanned && <span className="tag">Yasaklı</span>}
      </div>
      <div className="muted">Şikayet edilen: {group.reportedNick} · Son şikayet: {formatTime(group.lastReportedAt)}</div>
      <div className="muted">Sebepler: {summarizeReasons(group.items)}</div>
      {!isUserReport && group.contentSnapshot && <p className="report-card__snapshot">{group.contentSnapshot}</p>}
      {!isUserReport && !group.targetExists && <p className="muted">Bu içerik artık yok (silinmiş ya da süresi dolmuş).</p>}

      <button type="button" className="link-button" onClick={() => setIsDetailOpen(!isDetailOpen)}>
        {isDetailOpen ? "Şikayet edenleri gizle" : "Şikayet edenleri göster"}
      </button>
      {isDetailOpen && (
        <ul className="report-card__items">
          {group.items.map((item) => (
            <li key={`${item.reporterNick}-${item.createdAt}`}>
              <strong>{item.reporterNick}</strong> · {reasonLabel(item.reason)} · <span className="muted">{formatTime(item.createdAt)}</span>
              {item.details && <div className="muted">{item.details}</div>}
            </li>
          ))}
        </ul>
      )}

      <div className="report-card__actions">
        {canModerateContent && <button type="button" className="btn btn--small" onClick={onModerateContent}>İçeriğe işlem</button>}
        <button type="button" className="btn btn--small" onClick={onModerateUser}>Kişiye işlem</button>
        <button type="button" className="btn btn--small" onClick={onToggleResolved} disabled={isBusy}>
          {isResolvedList ? "Yeniden aç" : "Çözüldü işaretle"}
        </button>
      </div>
    </div>
  );
}
