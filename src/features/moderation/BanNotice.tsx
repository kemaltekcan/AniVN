import { describeBanEnd } from "../../domain/moderation";
import { useModeration } from "./useModeration";

// Yazma yasağı olan kişiye uygulamanın en üstünde gösterilen bilgi: ne zamana kadar ve sebebi.
export function BanNotice() {
  const { ban } = useModeration();
  if (!ban) return null;

  return (
    <div className="ban-notice" role="status">
      <strong>Yazma yasağın var ({describeBanEnd(ban)}).</strong>
      <span> Okuyabilir, puan verebilir ve beğenebilirsin; gönderi, yorum, mesaj ve inceleme yazamaz, profilini değiştiremezsin.</span>
      {ban.reason && <span className="ban-notice__reason"> Sebep: {ban.reason}</span>}
    </div>
  );
}
