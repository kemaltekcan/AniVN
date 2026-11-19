import { useEffect } from "react";
import { usePolling } from "../../lib/usePolling";
import { touchPresence } from "./relationshipsService";

const HEARTBEAT_INTERVAL_MS = 60000;

/** Uygulama açıkken (sekme görünürken) dakikada bir "buradayım" bilgisi gönderir; sekmeye dönülünce hemen gönderir. */
export function usePresenceHeartbeat(): void {
  useEffect(() => {
    void touchPresence();
  }, []);
  usePolling(touchPresence, HEARTBEAT_INTERVAL_MS);
}
