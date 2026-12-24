import { useEffect } from "react";
import { formatTimestamp } from "../../domain/format";
import type { Message } from "../../domain/types";

type Props = {
  messages: Message[];
  userId: string;
};

// Sohbetin mesajları, eskiden yeniye. Yeni mesaj gelince sayfa en alta kayar.
export function MessageList({ messages, userId }: Props) {
  // Sayfa kayar, yazma alanı altta sabit durur; yeni mesaj gelince sayfa en alta iner.
  useEffect(() => {
    window.scrollTo({ top: document.documentElement.scrollHeight });
  }, [messages.length]);

  return (
    <div className="message-list">
      {messages.map((message) => (
        <div key={message.id} className={`message ${message.senderId === userId ? "message--mine" : "message--theirs"}`}>
          <div>{message.text}</div>
          <div className="message__time">{formatTimestamp(message.createdAt)}</div>
        </div>
      ))}
    </div>
  );
}
