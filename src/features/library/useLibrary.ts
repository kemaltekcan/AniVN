import { useContext } from "react";
import { LibraryContext } from "./LibraryContext";
import type { LibraryContextValue } from "./LibraryContext";

export function useLibrary(): LibraryContextValue {
  const value = useContext(LibraryContext);
  if (!value) throw new Error("useLibrary, LibraryProvider içinde kullanılmalı.");
  return value;
}
