import { useEffect } from "react";
import type { ReactNode } from "react";

type Props = {
  label: string; // ekran okuyucular için başlık
  onClose: () => void;
  children: ReactNode;
};

// Tüm pencerelerin ortak kabuğu: karartılmış arka plan, Esc ile kapanma.
export function ModalFrame({ label, onClose, children }: Props) {
  useEffect(() => {
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [onClose]);

  return (
    <div className="overlay" role="dialog" aria-modal="true" aria-label={label}>
      <div className="dialog">{children}</div>
    </div>
  );
}
