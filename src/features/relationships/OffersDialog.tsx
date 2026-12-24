import { useEffect, useState } from "react";
import { LoadStatusNotice } from "../../components/LoadStatusNotice";
import { Avatar } from "../../components/ui/Avatar";
import { ModalFrame } from "../../components/ui/ModalFrame";
import { RELATIONSHIP_LABELS } from "../../domain/relationships";
import type { RelationshipOffer } from "../../domain/relationships";
import { profileTitle } from "../../domain/profile";
import type { LoadStatus } from "../../lib/loadStatus";
import { useAppState } from "../../state/useAppState";
import { fetchIncomingOffers, markOffersSeen, respondToOffer } from "./relationshipsService";
import { CloseIcon } from "../../components/ui/icons";

type Props = {
  onAccepted: () => void; // bir istek kabul edilince ilişkiler listesini yenilemek için
  onClose: () => void;
};

// Bana gelen ilişki istekleri. Ekran açılınca tüm istekler görülmüş sayılır (kırmızı sayı kaybolur).
export function OffersDialog({ onAccepted, onClose }: Props) {
  const { userId } = useAppState();
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [offers, setOffers] = useState<RelationshipOffer[]>([]);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [busyOfferId, setBusyOfferId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;
    fetchIncomingOffers(userId).then((result) => {
      if (isCancelled) return;
      if (result.error !== null) return setStatus("failed");
      setOffers(result.data);
      setStatus("ready");
      void markOffersSeen();
    });
    return () => { isCancelled = true; };
  }, [userId, loadAttempt]);

  async function handleRespond(offer: RelationshipOffer, accept: boolean) {
    if (busyOfferId) return;
    setBusyOfferId(offer.id);
    setError(null);
    const respondError = await respondToOffer(offer.id, accept);
    setBusyOfferId(null);
    if (respondError) {
      setError(respondError);
      setLoadAttempt(loadAttempt + 1); // istek artık geçerli değilse liste güncellensin
      return;
    }
    setOffers((current) => current.filter((item) => item.id !== offer.id));
    if (accept) onAccepted();
  }

  return (
    <ModalFrame label="İstekler" onClose={onClose}>
      <div className="dialog__header">
        <strong>İstekler</strong>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Kapat" autoFocus><CloseIcon /></button>
      </div>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="people-list">
        <LoadStatusNotice status={status} loadingMessage="Yükleniyor…" failedMessage="İstekler yüklenemedi." onRetry={() => { setStatus("loading"); setLoadAttempt(loadAttempt + 1); }} />
        {status === "ready" && offers.length === 0 && <p className="muted">Bekleyen istek yok.</p>}
        {status === "ready" && offers.map((offer) => {
          const title = profileTitle(offer.person);
          return (
            <div key={offer.id} className="offer-row">
              <div className="offer-row__who">
                <Avatar avatarUrl={offer.person.avatarUrl} fallbackLetter={title.replace("@", "").slice(0, 1).toUpperCase()} className="author-line__avatar" />
                <div className="people-row__text">
                  <strong>{title}</strong>
                  <div className="muted">{RELATIONSHIP_LABELS[offer.kind]} isteği gönderdi</div>
                </div>
              </div>
              <div className="offer-row__actions">
                <button type="button" className="btn btn--success" onClick={() => handleRespond(offer, true)} disabled={busyOfferId !== null}>Kabul et</button>
                <button type="button" className="btn btn--danger" onClick={() => handleRespond(offer, false)} disabled={busyOfferId !== null}>Reddet</button>
              </div>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}
