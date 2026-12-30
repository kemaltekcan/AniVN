import type { LibraryEntry, WorkType } from "./types";

/** Yalnızca testlerde kullanılan küçük liste kaydı: sadece kuralların baktığı alanlar doldurulur. */
export function testEntry(
  id: string,
  fields: { stars?: number; pinned?: boolean; showcaseSlot?: number | null; type?: WorkType } = {},
): LibraryEntry {
  const { stars = 5, pinned = false, showcaseSlot = null, type = "anime" } = fields;
  return { id, stars, pinned, showcaseSlot, work: { id, type, title: id } } as LibraryEntry;
}
