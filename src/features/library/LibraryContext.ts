import { createContext } from "react";
import type { LibraryEntry } from "../../domain/types";
import type { LoadStatus } from "../../lib/loadStatus";
import type { LibraryActions } from "./useLibraryActions";

export type LibraryContextValue = LibraryActions & {
  status: LoadStatus;
  entries: LibraryEntry[];
  reload: () => void; // yükleme başarısız olursa tekrar dener
};

export const LibraryContext = createContext<LibraryContextValue | null>(null);
