import { useCallback, useEffect, useState } from "react";
import type { ServiceResult } from "./serviceResult";
import { usePolling } from "./usePolling";

export type PolledCount = {
  count: number;
  /** Sayıyı hemen yeniler (örn. bir şey okundu işaretlenince). */
  refresh: () => Promise<void>;
};

/**
 * Sunucudaki bir sayıyı (okunmamış mesaj, okunmamış bildirim) açılışta yükler, sonra aralıkla yeniler.
 * fetchCount sabit bir fonksiyon olmalı (bileşenin içinde tanımlanmamalı). Yükleme başarısız olursa eski sayı kalır.
 */
export function usePolledCount(fetchCount: () => Promise<ServiceResult<number>>, intervalMs: number): PolledCount {
  const [count, setCount] = useState(0);

  const refresh = useCallback(async () => {
    const result = await fetchCount();
    if (result.error === null) setCount(result.data);
  }, [fetchCount]);

  useEffect(() => {
    let isCancelled = false;
    fetchCount().then((result) => {
      if (!isCancelled && result.error === null) setCount(result.data);
    });
    return () => { isCancelled = true; };
  }, [fetchCount]);

  usePolling(refresh, intervalMs);

  return { count, refresh };
}
