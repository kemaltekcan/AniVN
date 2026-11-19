import type { AppState, Profile } from "../domain/types";

export type AppAction = { type: "profileSaved"; profile: Profile };

export function appReducer(state: AppState, action: AppAction): AppState {
  return { ...state, profile: action.profile };
}
