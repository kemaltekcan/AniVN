import { reactionKey } from "../../domain/reactions";
import type { AnimeFormat, LibraryEntry, Reactions, ReactionsByKey, Work, WorkType } from "../../domain/types";
import { mapReactionRows } from "../reactions/reactionRows";
import type { CommentRow, LikeRow } from "../reactions/reactionRows";

// Veritabanından gelen satır biçimleri (sütun adları SQL'deki gibi).
export type WorkRow = { id: string; title: string; type: WorkType; release_year: number | null; anime_format: AnimeFormat | null; cover_url: string | null };

// works tablosundan bir eser gömerken istenen sütunlar (WorkRow ile aynı).
export const WORK_COLUMNS = "id, title, type, release_year, anime_format, cover_url";

export type LibraryRow = {
  id: string;
  rating: number;
  is_pinned: boolean;
  showcase_slot: number | null;
  review: string;
  reviewed_at: string | null;
  started_on: string | null;
  finished_on: string | null;
  work: WorkRow | null; // kullanıcıya görünmeyen eser için boş gelir
  review_likes: LikeRow[];
  review_comments: CommentRow[];
};

/** Bir liste kaydı ve incelemesinin beğeni/yorumları (bunlar ayrı bir yerde tutulur). */
export type MappedLibraryRow = { entry: LibraryEntry; reactions: Reactions };

export function mapWorkRow(row: WorkRow): Work {
  return { id: row.id, title: row.title, type: row.type, releaseYear: row.release_year, format: row.anime_format, coverUrl: row.cover_url };
}

/** Eseri görünmeyen (örn. yaşa uygun olmayan) kayıt için null döner. */
export function mapLibraryRow(row: LibraryRow, currentUserId: string): MappedLibraryRow | null {
  if (!row.work) return null;
  const entry: LibraryEntry = {
    id: row.id,
    work: mapWorkRow(row.work),
    stars: row.rating,
    pinned: row.is_pinned,
    showcaseSlot: row.showcase_slot,
    review: row.review,
    reviewedAt: row.reviewed_at ? Date.parse(row.reviewed_at) : 0,
    startedOn: row.started_on ?? "",
    finishedOn: row.finished_on ?? "",
  };
  return { entry, reactions: mapReactionRows(row.review_likes, row.review_comments, currentUserId) };
}

/** Birden fazla kaydın incelemeye ait beğeni/yorumlarını tek tabloda toplar. */
export function collectReviewReactions(mappedRows: MappedLibraryRow[]): ReactionsByKey {
  return Object.fromEntries(mappedRows.map(({ entry, reactions }) => [reactionKey({ kind: "review", entryId: entry.id }), reactions]));
}
