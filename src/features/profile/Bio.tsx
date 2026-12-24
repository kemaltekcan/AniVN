import { useState } from "react";

type Props = { text: string };

// Profil biyografisi: en fazla 2 satır görünür, uzunsa sonunda "…" olur; dokununca tamamı açılır, tekrar dokununca kapanır.
export function Bio({ text }: Props) {
  const [isExpanded, setIsExpanded] = useState(false);
  if (!text) return <p className="muted">Henüz biyografi yok.</p>;

  return (
    <p className={isExpanded ? "bio" : "bio bio--clamped"} onClick={() => setIsExpanded(!isExpanded)}>
      {text}
    </p>
  );
}
