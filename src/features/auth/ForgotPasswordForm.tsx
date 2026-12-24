import { useState } from "react";
import type { FormEvent } from "react";
import { PASSWORD_RESET_COOLDOWN_MINUTES } from "../../domain/passwordReset";
import { requestPasswordReset } from "./authService";
import { ArrowLeftIcon } from "../../components/ui/icons";

type Props = { onBack: () => void };

// Giriş ekranından şifre yenileme isteği: e-posta girilir, bağlantı gönderilir.
export function ForgotPasswordForm({ onBack }: Props) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSent, setIsSent] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail.includes("@")) return setError("Geçerli bir e-posta gir.");

    setError(null);
    setIsSubmitting(true);
    const requestError = await requestPasswordReset(trimmedEmail);
    setIsSubmitting(false);
    if (requestError) return setError(requestError);
    setIsSent(true);
  }

  const backButton = <button type="button" className="link-button" onClick={onBack}><ArrowLeftIcon size="1em" className="icon--inline" /> Girişe dön</button>;

  if (isSent) {
    return (
      <>
        {backButton}
        <div className="card">
          <p className="dialog__message">E-postanı kontrol et</p>
          <p className="muted">Bu e-posta ile kayıtlı bir hesap varsa şifre yenileme bağlantısı gönderdik. Bağlantıya basıp yeni şifreni belirle.</p>
          <p className="muted">Gelen kutunda görünmüyorsa spam (gereksiz) klasörünü kontrol et. Hâlâ gelmediyse {PASSWORD_RESET_COOLDOWN_MINUTES} dakika sonra tekrar isteyebilirsin.</p>
        </div>
      </>
    );
  }

  return (
    <>
      {backButton}
      <form className="card" onSubmit={handleSubmit}>
        <p className="dialog__message">Şifreni mi unuttun?</p>
        <label htmlFor="forgot-email">E-posta</label>
        <input id="forgot-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        <p className="muted">Nick değil, kayıt olurken kullandığın e-postayı yaz. Şifreni yenileyebileceğin bir bağlantı göndereceğiz.</p>
        {error && <p role="alert" className="error">{error}</p>}
        <button type="submit" className="btn btn--primary btn--wide" disabled={isSubmitting}>{isSubmitting ? "Gönderiliyor…" : "Bağlantı gönder"}</button>
      </form>
    </>
  );
}
