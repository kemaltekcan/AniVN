import type { Dispatch } from "react";
import type { LibraryEntry, NewEntryInput } from "../../domain/types";
import { addLibraryEntry, removeLibraryEntry, saveEntryReview, saveShowcaseSelection, setEntryPinned } from "./libraryService";
import type { LibraryAction } from "./libraryReducer";

/** Her işlem sunucuya yazılır; başarılı olursa ekrandaki liste güncellenir. Hata varsa Türkçe mesajı, yoksa null döner. */
export type LibraryActions = {
  addEntry: (input: NewEntryInput) => Promise<string | null>;
  removeEntry: (entryId: string) => Promise<string | null>;
  togglePin: (entryId: string) => Promise<string | null>;
  saveReview: (entryId: string, review: string, stars: number) => Promise<string | null>;
  saveShowcase: (entryIds: string[]) => Promise<string | null>;
};

const ENTRY_NOT_FOUND_MESSAGE = "Bu kayıt artık yok. Sayfayı yenile.";

export function createLibraryActions(userId: string, entries: LibraryEntry[], dispatch: Dispatch<LibraryAction>): LibraryActions {
  return {
    async addEntry(input) {
      const result = await addLibraryEntry(userId, input);
      if (result.error !== null) return result.error;
      dispatch({ type: "entryAdded", entry: result.data });
      return null;
    },

    async removeEntry(entryId) {
      const removeError = await removeLibraryEntry(entryId);
      if (removeError) return removeError;
      dispatch({ type: "entryRemoved", entryId });
      return null;
    },

    async togglePin(entryId) {
      const entry = entries.find((candidate) => candidate.id === entryId);
      if (!entry) return ENTRY_NOT_FOUND_MESSAGE;
      const isPinned = !entry.pinned;
      const pinError = await setEntryPinned(entryId, isPinned);
      if (pinError) return pinError;
      dispatch({ type: "pinSet", entryId, isPinned });
      return null;
    },

    async saveShowcase(entryIds) {
      const saveError = await saveShowcaseSelection(entryIds);
      if (saveError) return saveError;
      dispatch({ type: "showcaseSaved", entryIds });
      return null;
    },

    async saveReview(entryId, review, stars) {
      const result = await saveEntryReview(entryId, review, stars);
      if (result.error !== null) return result.error;
      dispatch({ type: "reviewSaved", entryId, review, stars, reviewedAt: result.data });
      return null;
    },
  };
}
