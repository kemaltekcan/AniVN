import type { LibraryEntry } from "../../domain/types";
import type { LoadStatus } from "../../lib/loadStatus";

export type LibraryState = {
  status: LoadStatus;
  entries: LibraryEntry[]; // en yeni eklenen başta
};

export const INITIAL_LIBRARY_STATE: LibraryState = { status: "loading", entries: [] };

export type LibraryAction =
  | { type: "loadStarted" }
  | { type: "loaded"; entries: LibraryEntry[] }
  | { type: "loadFailed" }
  | { type: "entryAdded"; entry: LibraryEntry }
  | { type: "entryRemoved"; entryId: string }
  | { type: "showcaseSaved"; entryIds: string[] }
  | { type: "pinSet"; entryId: string; isPinned: boolean }
  | { type: "reviewSaved"; entryId: string; review: string; stars: number; reviewedAt: number };

function updateEntry(state: LibraryState, entryId: string, update: (entry: LibraryEntry) => LibraryEntry): LibraryState {
  return { ...state, entries: state.entries.map((entry) => (entry.id === entryId ? update(entry) : entry)) };
}

export function libraryReducer(state: LibraryState, action: LibraryAction): LibraryState {
  switch (action.type) {
    case "loadStarted":
      return { ...state, status: "loading" };
    case "loaded":
      return { status: "ready", entries: action.entries };
    case "loadFailed":
      return { ...state, status: "failed" };
    case "entryAdded":
      return { ...state, entries: [action.entry, ...state.entries] };
    case "entryRemoved":
      return { ...state, entries: state.entries.filter((entry) => entry.id !== action.entryId) };
    case "showcaseSaved":
      return {
        ...state,
        entries: state.entries.map((entry) => ({ ...entry, showcaseSlot: action.entryIds.indexOf(entry.id) + 1 || null })),
      };
    case "pinSet":
      return updateEntry(state, action.entryId, (entry) => ({ ...entry, pinned: action.isPinned }));
    case "reviewSaved":
      return updateEntry(state, action.entryId, (entry) => ({ ...entry, review: action.review, stars: action.stars, reviewedAt: action.reviewedAt }));
  }
}
