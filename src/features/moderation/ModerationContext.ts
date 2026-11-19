import { createContext } from "react";
import type { ContentKind, WritingBan } from "../../domain/moderation";

export type ModerationState = {
  /** Düğmeleri göstermek için; asıl yetki kontrolü her işlemde sunucuda yapılır. */
  isModerator: boolean;
  /** Bende yazma yasağı varsa; yoksa boş. */
  ban: WritingBan | null;
  /** Moderasyonla silinen içeriği bu oturumda listelerden gizler (sayfa yenilenince sunucu zaten göstermez). */
  hideContent: (kind: ContentKind, id: string) => void;
  isContentHidden: (kind: ContentKind, id: string) => boolean;
};

// Sağlayıcı yoksa kimse moderatör değildir ve hiçbir şey gizli değildir.
export const ModerationContext = createContext<ModerationState>({
  isModerator: false,
  ban: null,
  hideContent: () => {},
  isContentHidden: () => false,
});
