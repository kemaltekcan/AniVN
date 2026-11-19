import { createContext } from "react";
import type { Dispatch } from "react";
import type { AppState } from "../domain/types";
import type { AppAction } from "./appState";

export type AppStateValue = {
  state: AppState;
  dispatch: Dispatch<AppAction>;
  userId: string; // giriş yapmış kullanıcının kimliği
};

export const AppStateContext = createContext<AppStateValue | null>(null);
