import { useEffect, useState } from "react";
import type { ReportGroup } from "../../domain/reportsPanel";
import type { LoadStatus } from "../../lib/loadStatus";
import { fetchReportGroups, setReportsResolved } from "./reportsPanelService";

type ReportGroupsState = { status: LoadStatus; groups: ReportGroup[] };

export type ReportGroups = ReportGroupsState & {
  reload: () => void; // yükleme başarısız olursa ya da işlemden sonra listeyi yeniler
  /** Çözüldü işaretler / yeniden açar ve satırı bu listeden çıkarır. Hata varsa Türkçe mesajı, yoksa null döndürür. */
  setResolved: (group: ReportGroup, isResolved: boolean) => Promise<string | null>;
};

/** Moderatörün şikayet listesi: bekleyenler ya da çözülenler. */
export function useReportGroups(isResolved: boolean): ReportGroups {
  const [state, setState] = useState<ReportGroupsState>({ status: "loading", groups: [] });
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    fetchReportGroups(isResolved).then((result) => {
      if (isCancelled) return;
      if (result.error !== null) return setState((current) => ({ ...current, status: "failed" }));
      setState({ status: "ready", groups: result.data });
    });
    return () => { isCancelled = true; };
  }, [isResolved, loadAttempt]);

  async function setResolved(group: ReportGroup, resolved: boolean) {
    const resolveError = await setReportsResolved(group.targetKind, group.targetId, resolved);
    if (resolveError) return resolveError;
    setState((current) => ({
      ...current,
      groups: current.groups.filter((other) => !(other.targetKind === group.targetKind && other.targetId === group.targetId)),
    }));
    return null;
  }

  function reload() {
    setState((current) => ({ ...current, status: "loading" }));
    setLoadAttempt(loadAttempt + 1);
  }

  return { ...state, reload, setResolved };
}
