import { createContext } from "react";

export type ProfileNavigation = {
  /** Kullanıcının profil sayfasını açar; kendi kimliğimizse Profil sekmesine gider. */
  openProfile: (userId: string) => void;
};

// Sağlayıcı yoksa (örn. testlerde) profil açma işlemi sessizce hiçbir şey yapmaz.
export const ProfileNavigationContext = createContext<ProfileNavigation>({ openProfile: () => {} });
