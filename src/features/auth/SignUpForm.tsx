import { useState } from "react";
import type { FormEvent } from "react";
import type { BirthDate } from "../../domain/birthDate";
import { GENDERS } from "../../domain/gender";
import type { Gender } from "../../domain/gender";
import { MINIMUM_AGE, PASSWORD_MIN_LENGTH } from "../../domain/rules";
import { validateSignUp } from "../../domain/signUp";
import { SIGN_UP_EMAIL_COOLDOWN_MINUTES, remainingCooldownMinutes } from "../../domain/signUpCooldown";
import { readLastSignUpEmailAt, writeLastSignUpEmailAt } from "../../lib/signUpCooldownStorage";
import { signUp } from "./authService";
import { BirthDateFields } from "./BirthDateFields";
import type { BirthDateParts } from "./BirthDateFields";
import { KvkkNoticeDialog } from "./KvkkNoticeDialog";

const TODAY = new Date(); // sayfa açıldığındaki tarih; yıl listesi ve yaş kontrolü bununla yapılır
const EMPTY_BIRTH_DATE: BirthDateParts = { day: "", month: "", year: "" };

/** Üç alan da seçilmediyse null; bir kısmı eksikse de null (doğrulama "Doğum tarihini seç" der). */
function toBirthDate(parts: BirthDateParts): BirthDate | null {
  if (parts.day === "" || parts.month === "" || parts.year === "") return null;
  return { year: Number(parts.year), month: Number(parts.month), day: Number(parts.day) };
}

export function SignUpForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [nick, setNick] = useState("");
  const [birthDateParts, setBirthDateParts] = useState<BirthDateParts>(EMPTY_BIRTH_DATE);
  const [gender, setGender] = useState<Gender | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isConfirmationSent, setIsConfirmationSent] = useState(false);
  const [hasReadNotice, setHasReadNotice] = useState(false);
  const [isNoticeOpen, setIsNoticeOpen] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const input = { email: email.trim(), password, nick: nick.trim().toLowerCase(), birthDate: toBirthDate(birthDateParts), gender };
    const validationError = validateSignUp(input, TODAY);
    if (validationError) return setError(validationError);
    if (!hasReadNotice) return setError("Devam etmek için aydınlatma metnini okuduğunu işaretle.");

    // Bu cihazdan 15 dakikada bir doğrulama e-postası istenebilir (tarayıcı depolaması; sunucudaki gönderim sınırına ek bir kolaylık).
    const waitMinutes = remainingCooldownMinutes(readLastSignUpEmailAt(), Date.now());
    if (waitMinutes > 0) return setError(`Doğrulama e-postası için ${waitMinutes} dakika sonra tekrar deneyebilirsin.`);

    setError(null);
    setIsSubmitting(true);
    const result = await signUp(input);
    setIsSubmitting(false);
    if (result.error) return setError(result.error);
    if (result.needsEmailConfirmation) writeLastSignUpEmailAt(Date.now());
    setIsConfirmationSent(result.needsEmailConfirmation);
  }

  if (isConfirmationSent) {
    return (
      <div className="card">
        <p className="dialog__message">E-postanı kontrol et</p>
        <p className="muted">Gönderdiğimiz bağlantıya basarak hesabını doğrula, sonra giriş yap.</p>
        <p className="muted">E-posta gelen kutunda görünmüyorsa spam (gereksiz) klasörünü kontrol et. Hâlâ gelmediyse {SIGN_UP_EMAIL_COOLDOWN_MINUTES} dakika sonra tekrar kayıt olmayı deneyebilirsin.</p>
      </div>
    );
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <label htmlFor="signup-email">E-posta</label>
      <input id="signup-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />

      <label htmlFor="signup-password">Şifre</label>
      <input id="signup-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={PASSWORD_MIN_LENGTH} autoComplete="new-password" required />

      <label htmlFor="signup-nick">Nick</label>
      <input id="signup-nick" value={nick} onChange={(e) => setNick(e.target.value)} maxLength={20} autoCapitalize="none" placeholder="örn. kullanici_01" required />
      <p className="muted">Sonradan değiştirilemez.</p>

      <label id="signup-birth-label">Doğum tarihi</label>
      <BirthDateFields value={birthDateParts} onChange={setBirthDateParts} today={TODAY} />
      <p className="muted">AniVN {MINIMUM_AGE} yaş ve üzeri içindir. Doğum tarihin başkalarına gösterilmez.</p>

      <label id="signup-gender-label">Cinsiyet</label>
      <div className="type-tabs" role="group" aria-labelledby="signup-gender-label">
        {GENDERS.map((option) => (
          <button key={option.value} type="button" className={`gender-button gender-button--${option.value}`} aria-pressed={gender === option.value} onClick={() => setGender(option.value)} aria-label={option.label} title={option.label}>
            <span className="gender-symbol">{option.symbol}</span>
          </button>
        ))}
      </div>
      <p className="muted">Kayıttan sonra değiştirilemez. Profilinde herkese görünür.</p>

      <label className="checkbox-label">
        <input type="checkbox" checked={hasReadNotice} onChange={(e) => setHasReadNotice(e.target.checked)} />
        KVKK aydınlatma metnini okudum.
      </label>
      <button type="button" className="link-button" onClick={() => setIsNoticeOpen(true)}>Aydınlatma metnini oku</button>

      {error && <p role="alert" className="error">{error}</p>}
      <button type="submit" className="btn btn--primary btn--wide" disabled={isSubmitting}>{isSubmitting ? "Kaydediliyor…" : "Kayıt ol"}</button>
      {isNoticeOpen && <KvkkNoticeDialog onClose={() => setIsNoticeOpen(false)} />}
    </form>
  );
}
