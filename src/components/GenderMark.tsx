import { GENDER_INFO } from "../domain/gender";
import type { Gender } from "../domain/gender";

// Adın yanında küçük cinsiyet sembolü: ♂ mavi, ♀ pembe.
export function GenderMark({ gender }: { gender: Gender }) {
  const { symbol, label } = GENDER_INFO[gender];
  return <span className={`gender-mark gender-mark--${gender}`} role="img" aria-label={label} title={label}>{symbol}</span>;
}
