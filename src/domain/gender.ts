export type Gender = "male" | "female";

export const GENDER_INFO: Record<Gender, { symbol: string; label: string }> = {
  male: { symbol: "♂", label: "Erkek" },
  female: { symbol: "♀", label: "Kadın" },
};

export const GENDERS: { value: Gender; symbol: string; label: string }[] = [
  { value: "male", ...GENDER_INFO.male },
  { value: "female", ...GENDER_INFO.female },
];

/** Sunucudan gelen değeri güvenle çevirir; bilinmeyen ya da boş değer null olur. */
export function toGender(value: string | null | undefined): Gender | null {
  return value === "male" || value === "female" ? value : null;
}

/** Supabase kullanıcı listesinde (Authentication > Users > Display name) görünen etiket: "nick · Erkek". */
export function authDisplayName(nick: string, gender: Gender): string {
  return `${nick} · ${GENDER_INFO[gender].label}`;
}
