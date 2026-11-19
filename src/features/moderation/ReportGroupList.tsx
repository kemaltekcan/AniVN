import { useState } from "react";
import { LoadStatusNotice } from "../../components/LoadStatusNotice";
import { contentKindOf } from "../../domain/reportsPanel";
import type { ReportGroup } from "../../domain/reportsPanel";
import type { ModerationKind } from "../../domain/moderation";
import { ModerationDialog } from "./ModerationDialog";
import { ReportGroupCard } from "./ReportGroupCard";
import { useReportGroups } from "./useReportGroups";

type Props = { isResolved: boolean };

type DialogTarget = { kind: ModerationKind; targetId: string; ownerId: string; subject: string };

// Bekleyen ya da çözülen şikayetlerin listesi. İşlem düğmeleri mevcut moderasyon penceresini açar.
export function ReportGroupList({ isResolved }: Props) {
  const { status, groups, reload, setResolved } = useReportGroups(isResolved);
  const [dialogTarget, setDialogTarget] = useState<DialogTarget | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  function openContentDialog(group: ReportGroup) {
    const kind = contentKindOf(group.targetKind);
    if (kind === null) return;
    setDialogTarget({ kind, targetId: group.targetId, ownerId: group.reportedUserId, subject: "Bu içerikle" });
  }

  function openUserDialog(group: ReportGroup) {
    setDialogTarget({ kind: "user", targetId: group.reportedUserId, ownerId: group.reportedUserId, subject: `${group.reportedNick} kişisiyle` });
  }

  async function handleToggleResolved(group: ReportGroup) {
    if (isBusy) return;
    setIsBusy(true);
    setError(await setResolved(group, !isResolved));
    setIsBusy(false);
  }

  return (
    <>
      <LoadStatusNotice status={status} loadingMessage="Yükleniyor…" failedMessage="Şikayetler yüklenemedi." onRetry={reload} />
      {status === "ready" && groups.length === 0 && <p className="muted">{isResolved ? "Çözülen şikayet yok." : "Bekleyen şikayet yok."}</p>}
      {status === "ready" && groups.map((group) => (
        <ReportGroupCard
          key={`${group.targetKind}:${group.targetId}`}
          group={group}
          isResolvedList={isResolved}
          isBusy={isBusy}
          onModerateContent={() => openContentDialog(group)}
          onModerateUser={() => openUserDialog(group)}
          onToggleResolved={() => handleToggleResolved(group)}
        />
      ))}
      {error && <p role="alert" className="error">{error}</p>}
      {dialogTarget && <ModerationDialog {...dialogTarget} onClose={() => setDialogTarget(null)} onApplied={reload} />}
    </>
  );
}
