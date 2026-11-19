import { useState } from "react";
import { RELATIONSHIP_LABELS, offerAvailability } from "../../domain/relationships";
import type { RelationshipStatus } from "../../domain/relationships";
import type { PersonSummary } from "../../domain/types";
import { OfferDialog } from "./OfferDialog";

type Props = {
  person: PersonSummary;
  status: RelationshipStatus | null; // henüz yüklenmediyse null; düğme pasif görünür
  onChanged: () => void; // istek gönderilince durumu yenilemek için
};

// Başka birinin profilindeki mavi "İstek gönder" düğmesi. Sadece birbirini takip eden kişiler basabilir.
export function OfferButton({ person, status, onChanged }: Props) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const availability = status ? offerAvailability(status) : "need_mutual_follow";

  const labels = {
    can_offer: "İstek gönder",
    need_mutual_follow: "İstek gönder",
    offer_sent: "İstek gönderildi",
    offer_received: "İstek geldi",
    related: status?.kind ? RELATIONSHIP_LABELS[status.kind] : "İlişki",
  };

  return (
    <>
      <button type="button" className="relation-button" onClick={() => setIsDialogOpen(true)} disabled={availability !== "can_offer"}>
        {labels[availability]}
      </button>
      {isDialogOpen && (
        <OfferDialog
          person={person}
          onSent={() => {
            setIsDialogOpen(false);
            onChanged();
          }}
          onClose={() => setIsDialogOpen(false)}
        />
      )}
    </>
  );
}
