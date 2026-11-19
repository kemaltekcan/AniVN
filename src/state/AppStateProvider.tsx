import { useReducer } from "react";
import type { ReactNode } from "react";
import type { Profile } from "../domain/types";
import { appReducer } from "./appState";
import { AppStateContext } from "./AppStateContext";

type Props = {
  userId: string;
  profile: Profile; // sunucudan gelen profil
  children: ReactNode;
};

export function AppStateProvider({ userId, profile, children }: Props) {
  const [state, dispatch] = useReducer(appReducer, { profile });
  return <AppStateContext.Provider value={{ state, dispatch, userId }}>{children}</AppStateContext.Provider>;
}
