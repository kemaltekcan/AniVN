import { useCallback, useEffect, useState } from "react";
import type { ReactNode } from "react";
import type { ContentKind, WritingBan } from "../../domain/moderation";
import { usePolling } from "../../lib/usePolling";
import { ModerationContext } from "./ModerationContext";
import { fetchIsModerator, fetchMyBan } from "./moderationService";

const BAN_REFRESH_INTERVAL_MS = 5 * 60 * 1000;

const contentKey = (kind: ContentKind, id: string) => `${kind}:${id}`;

// Moderatör mü ve yazma yasağım var mı sorusunu bir kez yükler; yasak durumunu 5 dakikada bir yeniler.
// Yükleme başarısız olursa moderatör değilmişim gibi davranılır (güvenli taraf; sunucu zaten kontrol eder).
export function ModerationProvider({ children }: { children: ReactNode }) {
  const [isModerator, setIsModerator] = useState(false);
  const [ban, setBan] = useState<WritingBan | null>(null);
  const [hiddenKeys, setHiddenKeys] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    let isCancelled = false;
    fetchIsModerator().then((result) => {
      if (!isCancelled && result.error === null) setIsModerator(result.data);
    });
    return () => { isCancelled = true; };
  }, []);

  const refreshBan = useCallback(async () => {
    const result = await fetchMyBan();
    if (result.error === null) setBan(result.data);
  }, []);

  useEffect(() => {
    let isCancelled = false;
    fetchMyBan().then((result) => {
      if (!isCancelled && result.error === null) setBan(result.data);
    });
    return () => { isCancelled = true; };
  }, []);

  usePolling(refreshBan, BAN_REFRESH_INTERVAL_MS);

  const hideContent = useCallback((kind: ContentKind, id: string) => {
    setHiddenKeys((current) => new Set(current).add(contentKey(kind, id)));
  }, []);

  const isContentHidden = useCallback((kind: ContentKind, id: string) => hiddenKeys.has(contentKey(kind, id)), [hiddenKeys]);

  return <ModerationContext.Provider value={{ isModerator, ban, hideContent, isContentHidden }}>{children}</ModerationContext.Provider>;
}
