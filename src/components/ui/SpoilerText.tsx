import { useState } from "react";

// İnceleme metni önce karartılı gelir; dokununca açılır.
export function SpoilerText({ text }: { text: string }) {
  const [isRevealed, setIsRevealed] = useState(false);

  if (isRevealed) return <p className="review-text">{text}</p>;

  return (
    <button type="button" className="spoiler" onClick={() => setIsRevealed(true)} aria-label="Spoiler içerebilir. Görmek için dokun">
      <span aria-hidden="true">{text}</span>
    </button>
  );
}
