import { calculateAge, isRealDate } from "./birthDate";
import type { BirthDate } from "./birthDate";
import type { Gender } from "./gender";
import { MAXIMUM_AGE, MINIMUM_AGE, NICK_PATTERN, PASSWORD_MIN_LENGTH } from "./rules";

export type SignUpInput = {
  email: string;
  password: string;
  nick: string;
  birthDate: BirthDate | null; // gün/ay/yıl seçilmediyse null
  gender: Gender | null; // seçilmediyse null
};

/** Hata varsa Türkçe mesajı, yoksa null döndürür. Veritabanındaki kurallarla aynı olmalı. */
export function validateSignUp(input: SignUpInput, today: Date): string | null {
  if (!input.email.includes("@")) return "Geçerli bir e-posta gir.";
  if (input.password.length < PASSWORD_MIN_LENGTH) return `Şifre en az ${PASSWORD_MIN_LENGTH} karakter olmalı.`;
  if (!NICK_PATTERN.test(input.nick)) return "Nick 3-20 karakter olmalı: küçük harf, rakam ve alt çizgi.";
  if (input.birthDate === null) return "Doğum tarihini seç.";
  if (!isRealDate(input.birthDate)) return "Geçerli bir doğum tarihi seç.";
  const age = calculateAge(input.birthDate, today);
  if (age < MINIMUM_AGE) return `Kayıt için en az ${MINIMUM_AGE} yaşında olmalısın.`;
  if (age > MAXIMUM_AGE) return "Geçerli bir doğum tarihi seç.";
  if (input.gender === null) return "Cinsiyetini seç.";
  return null;
}
