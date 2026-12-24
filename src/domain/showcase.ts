import type { LibraryEntry } from "./types";

export const SHOWCASE_SIZE = 3;

/** Profil vitrini: seçilenler kendi sırasıyla; seçim yoksa listeye ilk eklenen eserler. entries en yeni eklenen başta gelir. */
export function showcaseEntries(entries: LibraryEntry[]): LibraryEntry[] {
  const chosen = entries
    .filter((entry) => entry.showcaseSlot !== null)
    .sort((a, b) => Number(a.showcaseSlot) - Number(b.showcaseSlot));
  return chosen.length > 0 ? chosen : entries.slice(-SHOWCASE_SIZE).reverse();
}

/** Pencerede bir esere dokununca: seçiliyse çıkar, değilse (yer varsa) sona ekler. */
export function toggleShowcaseSelection(selectedIds: string[], entryId: string): string[] {
  if (selectedIds.includes(entryId)) return selectedIds.filter((id) => id !== entryId);
  return selectedIds.length < SHOWCASE_SIZE ? [...selectedIds, entryId] : selectedIds;
}
