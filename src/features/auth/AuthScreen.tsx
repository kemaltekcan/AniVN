import { useState } from "react";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { SignInForm } from "./SignInForm";
import { SignUpForm } from "./SignUpForm";
import { startupLink } from "./startupLink";

type Mode = "signIn" | "signUp" | "forgotPassword";

export function AuthScreen() {
  const [mode, setMode] = useState<Mode>("signIn");

  return (
    <main className="app">
      <h1>AniVN</h1>
      {startupLink.hasLinkError && mode !== "forgotPassword" && <p role="alert" className="error">E-postadaki bağlantı geçersiz ya da süresi dolmuş. Şifre için “Şifremi unuttum” ile yeni bir bağlantı iste.</p>}
      {mode === "forgotPassword" ? (
        <ForgotPasswordForm onBack={() => setMode("signIn")} />
      ) : (
        <>
          <div className="type-tabs">
            <button type="button" aria-pressed={mode === "signIn"} onClick={() => setMode("signIn")}>Giriş yap</button>
            <button type="button" aria-pressed={mode === "signUp"} onClick={() => setMode("signUp")}>Kayıt ol</button>
          </div>
          {mode === "signIn" ? <SignInForm onForgotPassword={() => setMode("forgotPassword")} /> : <SignUpForm />}
        </>
      )}
    </main>
  );
}
