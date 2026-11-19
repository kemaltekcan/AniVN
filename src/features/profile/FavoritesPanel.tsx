import { favoriteEntries } from "../../domain/library";
import { LibraryStatusNotice } from "../library/LibraryStatusNotice";
import { useLibrary } from "../library/useLibrary";
import { FavoriteList } from "./FavoriteList";

type Props = { onEditReview: (entryId: string) => void };

// Kendi profilimizdeki favoriler (inceleme yazılabilir).
export function FavoritesPanel({ onEditReview }: Props) {
  const { status, entries, reload } = useLibrary();
  if (status !== "ready") return <LibraryStatusNotice status={status} onRetry={reload} />;

  return <FavoriteList entries={favoriteEntries(entries)} emptyMessage="Henüz eser eklemedin. Listem sekmesinden ekleyebilirsin." onEditReview={onEditReview} />;
}
