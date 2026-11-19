export const MIN_NICK_SEARCH_LENGTH = 2;

/** Arama kutusuna yazılanı nick kurallarına (küçük harf, rakam, alt çizgi) uygun hâle getirir; baştaki @ atılır. */
export function toNickSearchTerm(text: string): string {
  return text.trim().replace(/^@/, "").toLowerCase().replace(/[^a-z0-9_]/g, "");
}
