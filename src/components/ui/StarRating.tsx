import { MAX_STARS } from "../../domain/rules";
import { StarIcon } from "./icons";

const STAR_NUMBERS = Array.from({ length: MAX_STARS }, (_, index) => index + 1);
const LABELED_STARS = [1, 5, 10];

type Props = {
  value: number;
  onChange?: (stars: number) => void; // verilmezse sadece gösterir
};

export function StarRating({ value, onChange }: Props) {
  if (!onChange) {
    return (
      <span className="stars" role="img" aria-label={`${value} yıldız`}>
        {STAR_NUMBERS.map((n) => <StarIcon key={n} size="1em" filled={n <= value} />)}
      </span>
    );
  }

  return (
    <div className="star-input" role="group" aria-label="Puan">
      {STAR_NUMBERS.map((n) => (
        <div key={n} className="star-input__cell">
          <button type="button" aria-label={`${n} yıldız`} aria-pressed={n === value} onClick={() => onChange(n)}>
            <StarIcon size="1em" filled={n <= value} />
          </button>
          <span>{LABELED_STARS.includes(n) ? n : ""}</span>
        </div>
      ))}
    </div>
  );
}
