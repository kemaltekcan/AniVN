import { useContext } from "react";
import { AppStateContext } from "./AppStateContext";
import type { AppStateValue } from "./AppStateContext";

export function useAppState(): AppStateValue {
  const value = useContext(AppStateContext);
  if (!value) throw new Error("useAppState, AppStateProvider içinde kullanılmalı.");
  return value;
}
