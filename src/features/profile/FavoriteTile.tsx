import { WorkCover } from "../../components/ui/WorkCover";
import { PinIcon, StarIcon } from "../../components/ui/icons";
import type { LibraryEntry } from "../../domain/types";

type Props = {
  entry: LibraryEntry;
  onOpen?: () => void; // sadece kendi listemizde verilir
};

// Favoriler ızgarasındaki tek eser: kapak, iki satıra kadar ad, puan; öne çıkansa köşede raptiye.
export function FavoriteTile({ entry, onOpen }: Props) {
  const content = (
    <>
      <span className="favorite-tile__cover">
        <WorkCover title={entry.work.title} coverUrl={entry.work.coverUrl} />
        {entry.pinned && (
          <span className="favorite-tile__pin" role="img" aria-label="Öne çıkan">
            <PinIcon size={13} />
          </span>
        )}
      </span>
      <span className="favorite-tile__title">{entry.work.title}</span>
      <span className="muted favorite-tile__rating">
        <StarIcon size="1em" className="icon--inline" filled /> {entry.stars}/10
      </span>
    </>
  );

  return onOpen
    ? <button type="button" className="favorite-tile" onClick={onOpen}>{content}</button>
    : <div className="favorite-tile">{content}</div>;
}
