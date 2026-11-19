import type { Gender } from "./gender";
import type { PersonSummary, Work } from "./types";

/** Öneriler sayfasında önerilen kişi: en fazla 3 ortak eser adıyla. */
export type SuggestedPerson = {
  person: PersonSummary;
  gender: Gender | null;
  sharedCount: number; // listelerinde ortak olan toplam eser sayısı
  sharedWorks: Work[]; // gösterilecek en fazla 3 ortak eser
};

/** Öneriler sayfasında önerilen eser. */
export type SuggestedWork = {
  work: Work;
  fanCount: number; // eseri sevenlerin (8+ puan ya da öne çıkaran) sayısı
  similarFanCount: number; // bunlardan zevki sana yakın olanların sayısı
};

/** Eserin neden önerildiğini anlatan kısa metin. */
export function describeWorkReason(suggestion: Pick<SuggestedWork, "fanCount" | "similarFanCount">): string {
  if (suggestion.similarFanCount > 0) return `Zevki sana yakın ${suggestion.similarFanCount} kişi sevdi`;
  return `${suggestion.fanCount} kişi sevdi`;
}

/** Kişi kartındaki ortak eser özeti: "3 ortak eser" ya da "Henüz ortak eser yok". */
export function describeSharedCount(sharedCount: number): string {
  return sharedCount > 0 ? `${sharedCount} ortak eser` : "Henüz ortak eser yok";
}

/** Gösterilmeyen ortak eser sayısı (kartta "+2 eser daha" için). */
export function hiddenSharedCount(suggestion: Pick<SuggestedPerson, "sharedCount" | "sharedWorks">): number {
  return Math.max(0, suggestion.sharedCount - suggestion.sharedWorks.length);
}

/** Sayfada gösterilen öneri sayısı: 15 eser + 15 kişi = 30. */
export const SUGGESTED_WORKS_LIMIT = 15;
export const SUGGESTED_PEOPLE_LIMIT = 15;
/** Sayfada art arda kaç eser, sonra kaç kişi geldiği (3 eser, 3 kişi, 3 eser, ...). */
export const SUGGESTION_BLOCK_SIZE = 3;

export type SuggestionItem =
  | { kind: "work"; suggestion: SuggestedWork }
  | { kind: "person"; suggestion: SuggestedPerson };

/** Eser ve kişi önerilerini 3 eser, 3 kişi, 3 eser, 3 kişi... sırasıyla tek listeye dizer. Biri biterse diğeri devam eder. */
export function interleaveSuggestions(works: SuggestedWork[], people: SuggestedPerson[], blockSize: number = SUGGESTION_BLOCK_SIZE): SuggestionItem[] {
  const items: SuggestionItem[] = [];
  for (let start = 0; start < Math.max(works.length, people.length); start += blockSize) {
    for (const suggestion of works.slice(start, start + blockSize)) items.push({ kind: "work", suggestion });
    for (const suggestion of people.slice(start, start + blockSize)) items.push({ kind: "person", suggestion });
  }
  return items;
}
