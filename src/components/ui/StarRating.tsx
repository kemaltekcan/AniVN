import { MAX_STARS } from "../../domain/rules";

const STAR_NUMBERS = Array.from({ length: MAX_STARS }, (_, index) => index + 1);
const LABELED_STARS = [1, 5, 10];

type Props = {
  value: number;
  onChange?: (stars: number) => void; // verilmezse sadece gösterir
};

export function StarRating({ value, onChange }: Props) {
  if (!onChange) {
    const text = STAR_NUMBERS.map((n) => (n <= value ? "★" : "☆")).join("");
    return <span className="stars" aria-label={`${value} yıldız`}>{text}</span>;
  }

  return (
    <div className="star-input" role="group" aria-label="Puan">
      {STAR_NUMBERS.map((n) => (
        <div key={n} className="star-input__cell">
          <button type="button" aria-label={`${n} yıldız`} aria-pressed={n === value} onClick={() => onChange(n)}>
            {n <= value ? "★" : "☆"}
          </button>
          <span>{LABELED_STARS.includes(n) ? n : ""}</span>
        </div>
      ))}
    </div>
  );
}
