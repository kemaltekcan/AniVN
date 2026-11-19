import { AuthScreen } from "./features/auth/AuthScreen";
import { ResetPasswordScreen } from "./features/auth/ResetPasswordScreen";
import { SignedInApp } from "./features/auth/SignedInApp";
import { useAuth } from "./features/auth/useAuth";

// Giriş yapmadan uygulama açılmaz.
export function Root() {
  const auth = useAuth();

  if (auth.status === "loading") return <main className="app"><p className="muted">Yükleniyor…</p></main>;
  if (auth.status === "signedOut") return <AuthScreen />;
  if (auth.status === "passwordRecovery") return <ResetPasswordScreen />;
  return <SignedInApp userId={auth.userId} />;
}
