import { useEffect, useState } from "react";
import { fetchPendingReportCount } from "./reportsPanelService";
import { useModeration } from "./useModeration";

type Props = { onOpen: () => void };

// Menüdeki "Şikayetler" düğmesi; sadece moderatörlere görünür, bekleyen şikayetli içerik sayısını gösterir.
export function ReportsMenuButton({ onOpen }: Props) {
  const { isModerator } = useModeration();
  const [pendingCount, setPendingCount] = useState<number | null>(null);

  useEffect(() => {
    if (!isModerator) return;
    let isCancelled = false;
    fetchPendingReportCount().then((result) => {
      if (!isCancelled && result.error === null) setPendingCount(result.data);
    });
    return () => { isCancelled = true; };
  }, [isModerator]);

  if (!isModerator) return null;

  return (
    <button type="button" className="btn btn--wide" onClick={onOpen}>
      Şikayetler{pendingCount ? <span className="tag tag--accent">{pendingCount}</span> : null}
    </button>
  );
}
