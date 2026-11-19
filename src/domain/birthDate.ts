import { MAXIMUM_AGE, MINIMUM_AGE } from "./rules";

/** Kayıt formunda seçilen doğum tarihi (ay 1-12). */
export type BirthDate = { year: number; month: number; day: number };

export const MONTH_NAMES = [
  "Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran",
  "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık",
];

/** Bir ayın kaç gün çektiği (ay 1-12). */
export function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

/** 30 Şubat gibi gerçek olmayan tarihleri yakalar. */
export function isRealDate(birthDate: BirthDate): boolean {
  const { year, month, day } = birthDate;
  if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) return false;
  if (month < 1 || month > 12) return false;
  return day >= 1 && day <= daysInMonth(year, month);
}

/** Sunucuya gönderilen biçim: YYYY-MM-DD */
export function toIsoDate(birthDate: BirthDate): string {
  const month = String(birthDate.month).padStart(2, "0");
  const day = String(birthDate.day).padStart(2, "0");
  return `${birthDate.year}-${month}-${day}`;
}

/** Bugüne göre tam yaş (doğum günü henüz gelmediyse bir eksik). */
export function calculateAge(birthDate: BirthDate, today: Date): number {
  const birthdayPassed =
    today.getMonth() + 1 > birthDate.month ||
    (today.getMonth() + 1 === birthDate.month && today.getDate() >= birthDate.day);
  return today.getFullYear() - birthDate.year - (birthdayPassed ? 0 : 1);
}

/** Yıl listesi: en genç olabilecek yıldan en yaşlıya doğru (yeni yıldan eskiye). */
export function birthYearOptions(today: Date): number[] {
  const newest = today.getFullYear() - MINIMUM_AGE;
  const oldest = today.getFullYear() - MAXIMUM_AGE;
  return Array.from({ length: newest - oldest + 1 }, (_, index) => newest - index);
}
