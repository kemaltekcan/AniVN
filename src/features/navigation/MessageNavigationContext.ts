import { createContext } from "react";

export type MessageNavigation = {
  /** Mesajlar sekmesini açıp verilen sohbeti gösterir. */
  openConversation: (conversationId: string) => void;
};

// Sağlayıcı yoksa (örn. testlerde) sohbet açma işlemi sessizce hiçbir şey yapmaz.
export const MessageNavigationContext = createContext<MessageNavigation>({ openConversation: () => {} });
