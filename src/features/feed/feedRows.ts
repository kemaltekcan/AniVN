import type { FeedReview } from "../../domain/feed";
import type { Reactions } from "../../domain/types";
import { mapLibraryRow } from "../library/libraryRows";
import type { LibraryRow } from "../library/libraryRows";
import { mapPersonRow, unknownPerson } from "../profile/personRows";
import type { PersonRow } from "../profile/personRows";

// Keşfet'teki inceleme satırı: liste kaydı + yazan kişi.
export type FeedReviewRow = LibraryRow & {
  user_id: string;
  author: PersonRow | null;
};

/** Bir inceleme ve beğeni/yorumları. Eseri kullanıcıya görünmeyen inceleme için null döner. */
export type MappedFeedReview = { review: FeedReview; reactions: Reactions };

export function mapFeedReviewRow(row: FeedReviewRow, currentUserId: string): MappedFeedReview | null {
  const mappedRow = mapLibraryRow(row, currentUserId);
  if (!mappedRow) return null;
  const author = row.author ? mapPersonRow(row.author) : unknownPerson(row.user_id);
  return { review: { entry: mappedRow.entry, author }, reactions: mappedRow.reactions };
}
