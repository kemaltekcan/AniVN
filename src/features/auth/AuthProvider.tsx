import { useEffect, useState } from "react";
import type { ReactNode } from "react";
import { supabase } from "../../lib/supabaseClient";
import { AuthContext } from "./AuthContext";
import type { AuthState } from "./AuthContext";
import { startupLink } from "./startupLink";

type SessionLike = { user: { id: string } } | null;

function toAuthState(session: SessionLike): AuthState {
  return session ? { status: "signedIn", userId: session.user.id } : { status: "signedOut" };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sessionState, setSessionState] = useState<AuthState>({ status: "loading" });
  // Şifre yenileme bağlantısıyla gelindiyse, yeni şifre belirlenene (ya da vazgeçilene) kadar true kalır.
  const [isRecovering, setIsRecovering] = useState(startupLink.isPasswordRecovery);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSessionState(toAuthState(data.session));
      if (!data.session) setIsRecovering(false); // bağlantı geçersizse yeni şifre ekranı açılmaz
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      setSessionState(toAuthState(session));
      if (event === "PASSWORD_RECOVERY") setIsRecovering(true);
      // Şifre güncellenince USER_UPDATED, vazgeçilip çıkış yapılınca SIGNED_OUT gelir.
      if (event === "USER_UPDATED" || event === "SIGNED_OUT") setIsRecovering(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const authState: AuthState = isRecovering && sessionState.status === "signedIn" ? { status: "passwordRecovery" } : sessionState;
  return <AuthContext.Provider value={authState}>{children}</AuthContext.Provider>;
}
