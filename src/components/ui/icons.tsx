import type { ReactNode } from "react";

// size sayı (piksel) ya da "1em" (yanındaki yazıyla birlikte büyür). filled: içi dolu çizim (beğeni, yıldız).
type IconProps = { size?: number | string; className?: string };

function Icon({ size, className, filled = false, children }: { size: number | string; className?: string; filled?: boolean; children: ReactNode }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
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
export function ArrowLeftIcon({ size = 22, className }: IconProps) {
  return <Icon size={size} className={className}><path d="M19 12H5" /><path d="m12 19-7-7 7-7" /></Icon>;
}

// Moderasyon: kalkan.
export function ShieldIcon() {
  return <Icon size={18}><path d="M12 3 4 6v6c0 4.5 3.4 7.7 8 9 4.6-1.3 8-4.5 8-9V6Z" /></Icon>;
}

// Kapat / sil: çarpı.
export function CloseIcon({ size = 18, className }: IconProps) {
  return <Icon size={size} className={className}><path d="M18 6 6 18" /><path d="m6 6 12 12" /></Icon>;
}

// Öne çıkar: raptiye.
export function PinIcon({ size = 18, className }: IconProps) {
  return <Icon size={size} className={className}><path d="M12 17v5" /><path d="M9 10.8a2 2 0 0 1-1.1 1.8l-1.8.9A2 2 0 0 0 5 15.2V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.8a2 2 0 0 0-1.1-1.8l-1.8-.9A2 2 0 0 1 15 10.8V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1Z" /></Icon>;
}

// Eser seç: açık kitap.
export function BookIcon({ size = 18, className }: IconProps) {
  return <Icon size={size} className={className}><path d="M12 7v14" /><path d="M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3Z" /></Icon>;
}

// Esere göre filtrele: huni.
export function FilterIcon({ size = 18, className }: IconProps) {
  return <Icon size={size} className={className}><path d="M22 3H2l8 9.5V19l4 2v-8.5Z" /></Icon>;
}

// Yorum: konuşma balonu.
export function CommentIcon({ size = 18, className }: IconProps) {
  return <Icon size={size} className={className}><path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12Z" /></Icon>;
}

// Beğeni: kalp (filled = beğenilmiş).
export function HeartIcon({ size = 18, className, filled = false }: IconProps & { filled?: boolean }) {
  return <Icon size={size} className={className} filled={filled}><path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z" /></Icon>;
}

// Puan: yıldız (filled = dolu).
export function StarIcon({ size = 18, className, filled = false }: IconProps & { filled?: boolean }) {
  return <Icon size={size} className={className} filled={filled}><path d="m12 2.5 2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 17.4l-5.8 3 1.1-6.5L2.6 9.3l6.5-.9Z" /></Icon>;
}
