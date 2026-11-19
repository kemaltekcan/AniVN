import { useState } from "react";
import type { FormEvent } from "react";
import { validateNewPassword } from "../../domain/passwordReset";
import { PASSWORD_MIN_LENGTH } from "../../domain/rules";
import { signOut, updatePassword } from "./authService";

// E-postadaki şifre yenileme bağlantısıyla gelen kişi yeni şifresini burada belirler.
// Kaydedilince oturum bilgisi güncellenir (AuthProvider) ve uygulama normal şekilde açılır.
export function ResetPasswordScreen() {
  const [password, setPassword] = useState("");
  const [repeatedPassword, setRepeatedPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const validationError = validateNewPassword(password, repeatedPassword);
    if (validationError) return setError(validationError);

    setError(null);
    setIsSubmitting(true);
    const saveError = await updatePassword(password);
    setIsSubmitting(false);
    if (saveError) setError(saveError);
  }

  return (
    <main className="app">
      <h1>AniVN</h1>
      <form className="card" onSubmit={handleSubmit}>
        <p className="dialog__message">Yeni şifreni belirle</p>
        <label htmlFor="reset-password">Yeni şifre</label>
        <input id="reset-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={PASSWORD_MIN_LENGTH} autoComplete="new-password" required />
        <label htmlFor="reset-password-repeat">Yeni şifre (tekrar)</label>
        <input id="reset-password-repeat" type="password" value={repeatedPassword} onChange={(e) => setRepeatedPassword(e.target.value)} minLength={PASSWORD_MIN_LENGTH} autoComplete="new-password" required />
        {error && <p role="alert" className="error">{error}</p>}
        <button type="submit" className="btn btn--primary btn--wide" disabled={isSubmitting}>{isSubmitting ? "Kaydediliyor…" : "Şifreyi kaydet"}</button>
        <button type="button" className="btn btn--wide" onClick={() => void signOut()} disabled={isSubmitting}>Vazgeç</button>
      </form>
    </main>
  );
}
