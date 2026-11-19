import { formatUnreadCount } from "../../domain/format";

type Props = {
  unseenCount: number;
  onClick: () => void;
};

// Kendi profilindeki mavi "İstekler" düğmesi; görülmemiş istek varsa köşesinde kırmızı sayı gösterir.
export function OffersButton({ unseenCount, onClick }: Props) {
  return (
    <button type="button" className="relation-button" onClick={onClick} aria-label={unseenCount > 0 ? `İstekler, ${unseenCount} yeni` : "İstekler"}>
      İstekler
      {unseenCount > 0 && <span className="unread-badge relation-button__badge">{formatUnreadCount(unseenCount)}</span>}
    </button>
  );
}
