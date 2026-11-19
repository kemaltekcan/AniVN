import { useState } from "react";
import { validateMessage } from "../../domain/messages";
import { MAX_MESSAGE_LENGTH } from "../../domain/rules";

type Props = { onSubmit: (text: string) => Promise<string | null> }; // hata mesajı ya da null

const COUNTER_VISIBLE_FROM = Math.floor(MAX_MESSAGE_LENGTH * 0.8); // sayaç sınıra yaklaşınca görünür

// Sohbetin en altında sabit duran yazma alanı: beyaz kutu ve mavi Gönder düğmesi.
export function MessageComposer({ onSubmit }: Props) {
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  async function handleSubmit() {
    if (isSending) return;
    const trimmedText = text.trim();
    const validationError = validateMessage(trimmedText);
    if (validationError) return setError(validationError);

    setIsSending(true);
    const submitError = await onSubmit(trimmedText);
    setIsSending(false);
    setError(submitError);
    if (submitError === null) setText("");
  }

  return (
    <div className="message-composer">
      {error && <p role="alert" className="error">{error}</p>}
      <div className="message-composer__row">
        <textarea className="message-composer__input" rows={1} value={text} maxLength={MAX_MESSAGE_LENGTH} onChange={(e) => setText(e.target.value)} placeholder="Mesaj yaz" aria-label="Mesaj metni" />
        <button type="button" className="btn btn--blue message-composer__send" onClick={handleSubmit} disabled={isSending}>{isSending ? "Gönderiliyor…" : "Gönder"}</button>
      </div>
      {text.length >= COUNTER_VISIBLE_FROM && <span className="muted message-composer__counter">{text.length}/{MAX_MESSAGE_LENGTH}</span>}
    </div>
  );
}
