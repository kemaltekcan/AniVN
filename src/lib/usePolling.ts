import { useEffect, useRef } from "react";

/**
 * poll fonksiyonunu belirli aralıkla çalıştırır. Önceki çağrı bitmeden yenisi başlamaz,
 * sekme arka plandayken çalışmaz, sekmeye dönülünce hemen bir kez çalışır.
 */
export function usePolling(poll: () => Promise<void>, intervalMs: number): void {
  const latestPoll = useRef(poll);
  useEffect(() => {
    latestPoll.current = poll;
  });

  useEffect(() => {
    let isRunning = false;

    async function runPoll() {
      if (isRunning || document.hidden) return;
      isRunning = true;
      try {
        await latestPoll.current();
      } finally {
        isRunning = false;
      }
    }

    const timerId = setInterval(runPoll, intervalMs);
    document.addEventListener("visibilitychange", runPoll);
    return () => {
      clearInterval(timerId);
      document.removeEventListener("visibilitychange", runPoll);
    };
  }, [intervalMs]);
}
