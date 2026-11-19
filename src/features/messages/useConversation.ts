import { useCallback, useEffect, useRef, useState } from "react";
import { latestIncomingTime, mergeMessages } from "../../domain/messages";
import type { Conversation, Message } from "../../domain/types";
import type { LoadStatus } from "../../lib/loadStatus";
import { usePolling } from "../../lib/usePolling";
import { useAppState } from "../../state/useAppState";
import { acceptMessageRequest, clearConversation, fetchConversation, fetchMessages, markConversationRead, sendMessage } from "./messagesService";

const MESSAGE_POLL_INTERVAL_MS = 10000;

type ConversationState = {
  status: LoadStatus;
  conversation: Conversation | null; // status "ready" iken her zaman dolu
  messages: Message[];
};

export type OpenConversation = ConversationState & {
  reload: () => void; // yükleme başarısız olursa tekrar dener
  /** Mesaj gönderir. Hata varsa Türkçe mesajı, yoksa null döndürür. */
  send: (text: string) => Promise<string | null>;
  /** Mesaj isteğini kabul eder. Hata varsa Türkçe mesajı, yoksa null döndürür. */
  accept: () => Promise<string | null>;
  /** Sohbeti sadece kendi tarafımızda siler. Hata varsa Türkçe mesajı, yoksa null döndürür. */
  clear: () => Promise<string | null>;
};

/**
 * Açık sohbet: ekran açılınca yüklenir, açık kaldığı sürece kısa aralıklarla yenilenir.
 * Karşı taraftan yeni mesaj görününce sohbet okundu işaretlenir; onUnreadChanged bunun ardından çağrılır.
 */
export function useConversation(conversationId: string, onUnreadChanged: () => void): OpenConversation {
  const { userId } = useAppState();
  const [state, setState] = useState<ConversationState>({ status: "loading", conversation: null, messages: [] });
  const [loadAttempt, setLoadAttempt] = useState(0);
  const markedUpToRef = useRef(0); // okundu işaretlenen en son karşı taraf mesajının zamanı

  const markReadIfNeeded = useCallback((messages: Message[]) => {
    const latestTime = latestIncomingTime(messages, userId);
    const previouslyMarkedTime = markedUpToRef.current;
    if (latestTime <= previouslyMarkedTime) return;

    markedUpToRef.current = latestTime;
    markConversationRead(conversationId).then((markError) => {
      if (markError) markedUpToRef.current = previouslyMarkedTime; // başarısız oldu; bir sonraki yenilemede tekrar denenir
      else onUnreadChanged();
    });
  }, [conversationId, userId, onUnreadChanged]);

  useEffect(() => {
    let isCancelled = false;
    Promise.all([fetchConversation(conversationId, userId), fetchMessages(conversationId)]).then(([conversationResult, messagesResult]) => {
      if (isCancelled) return;
      if (conversationResult.error !== null || messagesResult.error !== null) {
        return setState((current) => ({ ...current, status: "failed" }));
      }
      setState({ status: "ready", conversation: conversationResult.data, messages: messagesResult.data });
      markReadIfNeeded(messagesResult.data);
    });
    return () => { isCancelled = true; };
  }, [conversationId, userId, loadAttempt, markReadIfNeeded]);

  // Yenileme başarısız olursa ekran olduğu gibi kalır. Mesajlar birleştirilir, böylece az önce gönderdiğimiz mesaj kaybolmaz.
  usePolling(async () => {
    const [conversationResult, messagesResult] = await Promise.all([fetchConversation(conversationId, userId), fetchMessages(conversationId)]);
    if (conversationResult.error !== null || messagesResult.error !== null) return;
    setState((current) => ({
      status: "ready",
      conversation: conversationResult.data,
      messages: mergeMessages(current.messages, messagesResult.data),
    }));
    markReadIfNeeded(messagesResult.data);
  }, MESSAGE_POLL_INTERVAL_MS);

  async function send(text: string) {
    const result = await sendMessage(conversationId, text);
    if (result.error !== null) return result.error;
    setState((current) => ({ ...current, messages: mergeMessages(current.messages, [result.data]) }));
    return null;
  }

  async function accept() {
    const acceptError = await acceptMessageRequest(conversationId);
    if (acceptError) return acceptError;
    setState((current) => (current.conversation ? { ...current, conversation: { ...current.conversation, status: "accepted" } } : current));
    return null;
  }

  function clear() {
    return clearConversation(conversationId);
  }

  function reload() {
    setState((current) => ({ ...current, status: "loading" }));
    setLoadAttempt(loadAttempt + 1);
  }

  return { ...state, reload, send, accept, clear };
}
