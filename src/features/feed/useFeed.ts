import { useEffect, useState } from "react";
import type { FeedItem } from "../../domain/feed";
import type { LoadStatus } from "../../lib/loadStatus";
import { useAppState } from "../../state/useAppState";
import { useReactions } from "../reactions/useReactions";
import { fetchFeed } from "./feedService";

// Sonuç hangi yüklemeye (eser süzgeci + deneme sayısı) ait olduğunu bilir; süzgeç değişince eski sonuç gösterilmez.
type LoadedState = { key: string; status: "ready" | "failed"; items: FeedItem[] };

export type Feed = {
  status: LoadStatus;
  items: FeedItem[];
  reload: () => void; // yükleme başarısız olursa tekrar dener
};

/** Keşfet akışı: ekran her açıldığında ve eser süzgeci değiştiğinde sunucudan güncel paylaşımları yükler. */
export function useFeed(workId: string | null): Feed {
  const { userId } = useAppState();
  const { seedReactions } = useReactions();
  const [loaded, setLoaded] = useState<LoadedState | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const key = `${workId ?? "all"}|${loadAttempt}`;

  useEffect(() => {
    let isCancelled = false;
    fetchFeed(userId, workId).then((result) => {
      if (isCancelled) return;
      if (result.error !== null) return setLoaded({ key, status: "failed", items: [] });
      seedReactions(result.data.reactions);
      setLoaded({ key, status: "ready", items: result.data.items });
    });
    return () => { isCancelled = true; };
  }, [userId, workId, key, seedReactions]);

  const current = loaded !== null && loaded.key === key ? loaded : null;
  return {
    status: current?.status ?? "loading",
    items: current?.items ?? [],
    reload: () => setLoadAttempt(loadAttempt + 1),
  };
}
