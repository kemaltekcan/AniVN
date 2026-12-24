import { WorkCover } from "../../components/ui/WorkCover";
import { PinIcon } from "../../components/ui/icons";
import type { LibraryEntry } from "../../domain/types";

type Props = { entry: LibraryEntry; onOpen: () => void };

// Listem ızgarasındaki tek eser: kapak, ad ve puan. Dokununca düzenleme penceresi açılır.
export function LibraryTile({ entry, onOpen }: Props) {
  return (
    <button type="button" className="library-tile" onClick={onOpen}>
      <WorkCover title={entry.work.title} coverUrl={entry.work.coverUrl} />
      <span className="library-tile__title">{entry.work.title}</span>
      <span className="muted">
        {entry.stars}/10 {entry.pinned && <PinIcon size="1em" className="icon--inline" />}
      </span>
    </button>
  );
}
