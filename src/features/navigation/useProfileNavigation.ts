import { useContext } from "react";
import { ProfileNavigationContext } from "./ProfileNavigationContext";
import type { ProfileNavigation } from "./ProfileNavigationContext";

export function useProfileNavigation(): ProfileNavigation {
  return useContext(ProfileNavigationContext);
}
