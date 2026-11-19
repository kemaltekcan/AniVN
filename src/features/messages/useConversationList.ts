import { useEffect, useState } from "react";
import type { ConversationSummary } from "../../domain/types";
import type { LoadStatus } from "../../lib/loadStatus";
import { usePolling } from "../../lib/usePolling";
import { fetchConversations } from "./messagesService";

const LIST_POLL_INTERVAL_MS = 15000;

type ConversationListState = { status: LoadStatus; conversations: ConversationSummary[] };

export type ConversationList = ConversationListState & {
  reload: () => void; // yükleme başarısız olursa tekrar dener
};

/** Mesaj kutusu: ekran açılınca yüklenir, açık kaldığı sürece kısa aralıklarla sessizce yenilenir. */
export function useConversationList(): ConversationList {
  const [state, setState] = useState<ConversationListState>({ status: "loading", conversations: [] });
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    let isCancelled = false;
    fetchConversations().then((result) => {
      if (isCancelled) return;
      if (result.error !== null) return setState((current) => ({ ...current, status: "failed" }));
      setState({ status: "ready", conversations: result.data });
    });
    return () => { isCancelled = true; };
  }, [loadAttempt]);

  // Yenileme başarısız olursa ekrandaki liste olduğu gibi kalır; bir sonraki denemede düzelir.
  usePolling(async () => {
    const result = await fetchConversations();
    if (result.error === null) setState({ status: "ready", conversations: result.data });
  }, LIST_POLL_INTERVAL_MS);

  function reload() {
    setState((current) => ({ ...current, status: "loading" }));
    setLoadAttempt(loadAttempt + 1);
  }

  return { ...state, reload };
}
