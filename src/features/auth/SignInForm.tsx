import { useState } from "react";
import type { FormEvent } from "react";
import { signIn } from "./authService";

type Props = { onForgotPassword: () => void };

export function SignInForm({ onForgotPassword }: Props) {
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(await signIn(identifier, password));
    setIsSubmitting(false);
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <label htmlFor="signin-identifier">E-posta ya da nick</label>
      <input id="signin-identifier" value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
      <label htmlFor="signin-password">Şifre</label>
      <input id="signin-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
      {error && <p role="alert" className="error">{error}</p>}
      <button type="submit" className="btn btn--primary btn--wide" disabled={isSubmitting}>{isSubmitting ? "Giriş yapılıyor…" : "Giriş yap"}</button>
      <button type="button" className="link-button" onClick={onForgotPassword}>Şifremi unuttum</button>
    </form>
  );
}
