import { WRITING_BANNED_ERROR, WRITING_BANNED_MESSAGE } from "../../domain/moderation";
import type { LibraryEntry, NewEntryInput, ReactionsByKey, Work, WorkType } from "../../domain/types";
import { toSearchTerm } from "../../domain/library";
import { supabase } from "../../lib/supabaseClient";
import { failed, succeeded } from "../../lib/serviceResult";
import type { ServiceResult } from "../../lib/serviceResult";
import { REVIEW_REACTION_TABLES, reactionColumns } from "../reactions/reactionService";
import { collectReviewReactions, mapLibraryRow, mapWorkRow } from "./libraryRows";
import type { MappedLibraryRow } from "./libraryRows";
import type { LibraryRow, WorkRow } from "./libraryRows";

// Bir liste kaydı, eseriyle ve inceleme beğeni/yorumlarıyla birlikte tek sorguda gelir.
export const LIBRARY_COLUMNS =
  `id, rating, is_pinned, showcase_slot, review, reviewed_at, started_on, finished_on, work:works(id, title, type, release_year, anime_format, cover_url), ${reactionColumns(REVIEW_REACTION_TABLES)}`;

// Aramada fazladan getirilen eser sayısı: listede olanlar çıkarıldıktan sonra yeterli sonuç kalsın.
const SEARCH_FETCH_LIMIT = 15;

const UNIQUE_VIOLATION = "23505";
const ROW_LEVEL_SECURITY_VIOLATION = "42501";

function isMapped(row: MappedLibraryRow | null): row is MappedLibraryRow {
  return row !== null;
}

/** Bir kullanıcının listesi ve incelemelerinin beğeni/yorumları. */
export type LoadedLibrary = { entries: LibraryEntry[]; reactions: ReactionsByKey };

/** ownerId: listesini istediğimiz kişi; viewerId: bakan kişi (beğenisini ayırt etmek için). */
export async function fetchLibrary(ownerId: string, viewerId: string): Promise<ServiceResult<LoadedLibrary>> {
  // Liste kayıtları herkese açık olduğu için kimin listesini istediğimiz açıkça seçilir.
  const { data, error } = await supabase
    .from("library_entries")
    .select(LIBRARY_COLUMNS)
    .eq("user_id", ownerId)
    .order("created_at", { ascending: false });
  if (error) return failed("Listen yüklenemedi.");

  const mappedRows = (data as unknown as LibraryRow[]).map((row) => mapLibraryRow(row, viewerId)).filter(isMapped);
  return succeeded({ entries: mappedRows.map(({ entry }) => entry), reactions: collectReviewReactions(mappedRows) });
}

/** Katalogda ad, orijinal ad ve diğer adlara göre arar; sıralama ağırlığı yüksek (popüler) eserler üstte. Boş arama en popülerleri getirir. */
export async function searchWorks(type: WorkType, text: string): Promise<ServiceResult<Work[]>> {
  const term = toSearchTerm(text);
  let query = supabase
    .from("works")
    .select("id, title, type, release_year, anime_format, cover_url")
    .eq("type", type)
    .order("sort_weight", { ascending: false })
    .limit(SEARCH_FETCH_LIMIT);
  if (term) query = query.or(`title.ilike."%${term}%",original_title.ilike."%${term}%",alternative_titles.ilike."%${term}%"`);

  const { data, error } = await query;
  if (error) return failed("Katalog aranamadı. Tekrar dene.");
  return succeeded((data as unknown as WorkRow[]).map(mapWorkRow));
}

function describeAddError(error: { code?: string; message: string }): string {
  if (error.message === WRITING_BANNED_ERROR) return WRITING_BANNED_MESSAGE;
  if (error.code === UNIQUE_VIOLATION) return "Bu eser zaten listende.";
  if (error.code === ROW_LEVEL_SECURITY_VIOLATION) return "Bu eseri listene ekleyemezsin.";
  return "Eser eklenemedi. Tekrar dene.";
}

export async function addLibraryEntry(userId: string, input: NewEntryInput): Promise<ServiceResult<LibraryEntry>> {
  const { data, error } = await supabase
    .from("library_entries")
    .insert({
      work_id: input.workId,
      rating: input.stars,
      is_pinned: input.pinned,
      review: input.review,
      started_on: input.startedOn || null,
      finished_on: input.finishedOn || null,
    })
    .select(LIBRARY_COLUMNS)
    .single();
  if (error) return failed(describeAddError(error));

  const mappedRow = mapLibraryRow(data as unknown as LibraryRow, userId);
  return mappedRow ? succeeded(mappedRow.entry) : failed("Eser eklenemedi. Tekrar dene.");
}

/** Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function removeLibraryEntry(entryId: string): Promise<string | null> {
  const { error } = await supabase.from("library_entries").delete().eq("id", entryId);
  return error ? "Eser silinemedi. Tekrar dene." : null;
}

export async function setEntryPinned(entryId: string, isPinned: boolean): Promise<string | null> {
  const { error } = await supabase.from("library_entries").update({ is_pinned: isPinned }).eq("id", entryId);
  return error ? "Değişiklik kaydedilemedi. Tekrar dene." : null;
}

/** Vitrindeki eserleri sırasıyla kaydeder; boş liste otomatik vitrine döner. */
export async function saveShowcaseSelection(entryIds: string[]): Promise<string | null> {
  const { error } = await supabase.rpc("set_showcase", { entry_ids: entryIds });
  return error ? "Vitrin kaydedilemedi. Tekrar dene." : null;
}

/** İnceleme ve puan birlikte kaydedilir. İnceleme zamanını sunucu belirler (metin ya da puan değişince yenilenir); kaydedilen zamanı (milisaniye, inceleme yoksa 0) döndürür. */
export async function saveEntryReview(entryId: string, review: string, stars: number): Promise<ServiceResult<number>> {
  const { data, error } = await supabase
    .from("library_entries")
    .update({ review, rating: stars })
    .eq("id", entryId)
    .select("reviewed_at")
    .single();
  if (error) return failed(error.message === WRITING_BANNED_ERROR ? WRITING_BANNED_MESSAGE : "İnceleme kaydedilemedi. Tekrar dene.");

  const reviewedAt = (data as unknown as { reviewed_at: string | null }).reviewed_at;
  return succeeded(reviewedAt ? Date.parse(reviewedAt) : 0);
}
