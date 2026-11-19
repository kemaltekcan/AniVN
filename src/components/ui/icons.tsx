import type { ReactNode } from "react";

function Icon({ size, children }: { size: number; children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  );
}

export function MenuIcon() {
  return <Icon size={24}><path d="M4 6h16" /><path d="M4 12h16" /><path d="M4 18h16" /></Icon>;
}

export function PencilIcon() {
  return <Icon size={20}><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></Icon>;
}

export function GlobeIcon() {
  return <Icon size={22}><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3a14 14 0 0 1 0 18a14 14 0 0 1 0-18" /></Icon>;
}

export function BellIcon() {
  return <Icon size={24}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></Icon>;
}

// Şikayet: içinde ünlem olan üçgen.
export function WarningIcon() {
  return <Icon size={18}><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z" /><path d="M12 9v4" /><path d="M12 17h.01" /></Icon>;
}

// Engelle: ortasından çizgi geçen daire.
export function BlockIcon() {
  return <Icon size={18}><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6 18.4 18.4" /></Icon>;
}

// Görsel ekle: çerçeve içinde dağ ve güneş.
export function ImageIcon() {
  return <Icon size={20}><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path d="m21 15-5-5L5 21" /></Icon>;
}

// Geri: sola bakan ok.
export function ArrowLeftIcon() {
  return <Icon size={22}><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></Icon>;
}

// Moderasyon: kalkan.
export function ShieldIcon() {
  return <Icon size={18}><path d="M12 3 4 6v6c0 4.5 3.4 7.7 8 9 4.6-1.3 8-4.5 8-9V6Z" /></Icon>;
}
