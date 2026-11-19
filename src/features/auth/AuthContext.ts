import { createContext } from "react";

export type AuthState =
  | { status: "loading" }
  | { status: "signedOut" }
  | { status: "passwordRecovery" } // şifre yenileme bağlantısıyla gelindi; yeni şifre belirlenene kadar uygulama açılmaz
  | { status: "signedIn"; userId: string };

export const AuthContext = createContext<AuthState>({ status: "loading" });
