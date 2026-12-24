import { MAX_REVIEW_LENGTH, containsLink } from "./rules";
import type { AnimeFormat, LibraryEntry, NewEntryInput, Work, WorkType } from "./types";

export const WORK_TYPES: WorkType[] = ["anime", "visual_novel"];

export const WORK_TYPE_LABELS: Record<WorkType, string> = {
  anime: "Anime",
  visual_novel: "Visual novel",
};

const ANIME_FORMAT_LABELS: Record<AnimeFormat, string> = {
  TV: "TV",
  MOVIE: "Film",
  OVA: "OVA",
  ONA: "ONA",
  SPECIAL: "Özel",
};

/** Aynı adlı kayıtları ayırt etmek için kısa ayrıntı ("TV · 2006"); VN'lerde ve bilgi yoksa boş. */
export function describeWork(work: Pick<Work, "format" | "releaseYear">): string {
  const parts = [work.format ? ANIME_FORMAT_LABELS[work.format] : null, work.releaseYear];
  return parts.filter((part) => part !== null).join(" · ");
}

export function formatDate(isoDate: string): string {
  return isoDate ? isoDate.split("-").reverse().join(".") : "";
}

/** Bir türdeki eserler; öne çıkarılanlar en üstte, sonra eklenme sırası (yeni üstte). */
export function entriesOfType(entries: LibraryEntry[], type: WorkType): LibraryEntry[] {
  return entries
    .filter((entry) => entry.work.type === type)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned));
}

// Arama sorgusuna girmemesi gereken karakterler (sorgu söz dizimini bozabilir).
const SEARCH_FORBIDDEN_CHARACTERS = /[%_\\"*(),]/g;

/** Kullanıcının yazdığı metni katalog aramasına güvenle gönderilecek hâle getirir. */
export function toSearchTerm(text: string): string {
  return text.replace(SEARCH_FORBIDDEN_CHARACTERS, " ").replace(/\s+/g, " ").trim();
}

export function worksNotInLibrary(works: Work[], entries: LibraryEntry[]): Work[] {
  const addedWorkIds = new Set(entries.map((entry) => entry.work.id));
  return works.filter((work) => !addedWorkIds.has(work.id));
}

export function validateNewEntry(input: NewEntryInput): string | null {
  if (input.stars < 1) return "Yıldız vererek puan seç.";
  if (input.review.length > MAX_REVIEW_LENGTH) return `İnceleme en fazla ${MAX_REVIEW_LENGTH} karakter olabilir.`;
  if (containsLink(input.review)) return "Düşüncelerde link paylaşılamaz.";
  if (input.startedOn && input.finishedOn && input.finishedOn < input.startedOn) {
    return "Bitirme tarihi başlama tarihinden önce olamaz.";
  }
  return null;
}

export const FAVORITE_SORTS = ["default", "starsDesc", "starsAsc", "newest", "oldest"] as const;
export type FavoriteSort = (typeof FAVORITE_SORTS)[number];

export const FAVORITE_SORT_LABELS: Record<FavoriteSort, string> = {
  default: "Varsayılan",
  starsDesc: "Puan: yüksekten düşüğe",
  starsAsc: "Puan: düşükten yükseğe",
  newest: "En son eklenen",
  oldest: "İlk eklenen",
};

/**
 * Profildeki "Favoriler": tek türdeki eserler. Varsayılanda öne çıkarılanlar üstte, sonra yüksek puan;
 * diğer sıralamalarda öne çıkarma dikkate alınmaz. entries en yeni eklenen başta gelir.
 */
export function favoriteEntries(entries: LibraryEntry[], type: WorkType, sort: FavoriteSort): LibraryEntry[] {
  const ofType = entries.filter((entry) => entry.work.type === type);
  switch (sort) {
    case "default":
      return ofType.sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.stars - a.stars);
    case "starsDesc":
      return ofType.sort((a, b) => b.stars - a.stars);
    case "starsAsc":
      return ofType.sort((a, b) => a.stars - b.stars);
    case "newest":
      return ofType;
    case "oldest":
      return ofType.reverse();
  }
}

export function entriesWithReview(entries: LibraryEntry[]): LibraryEntry[] {
  return entries.filter((entry) => entry.review !== "");
}
