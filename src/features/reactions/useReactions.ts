import { useContext } from "react";
import { ReactionsContext } from "./ReactionsContext";
import type { ReactionsContextValue } from "./ReactionsContext";

export function useReactions(): ReactionsContextValue {
  const value = useContext(ReactionsContext);
  if (!value) throw new Error("useReactions, ReactionsProvider içinde kullanılmalı.");
  return value;
}
