import { usePolledCount } from "../../lib/usePolledCount";
import { fetchUnseenOfferCount } from "./relationshipsService";

const OFFER_POLL_INTERVAL_MS = 30000;

/** Kendi profilindeki "İstekler" düğmesinin kırmızı sayısı. */
export function useUnseenOfferCount(): { unseenCount: number; refreshUnseenCount: () => Promise<void> } {
  const { count, refresh } = usePolledCount(fetchUnseenOfferCount, OFFER_POLL_INTERVAL_MS);
  return { unseenCount: count, refreshUnseenCount: refresh };
}
