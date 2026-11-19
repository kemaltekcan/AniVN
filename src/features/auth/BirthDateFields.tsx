import { MONTH_NAMES, birthYearOptions, daysInMonth } from "../../domain/birthDate";

export type BirthDateParts = { day: string; month: string; year: string }; // seçilmediyse boş metin

type Props = {
  value: BirthDateParts;
  onChange: (value: BirthDateParts) => void;
  today: Date;
};

function dayCountFor(parts: BirthDateParts): number {
  return parts.year !== "" && parts.month !== "" ? daysInMonth(Number(parts.year), Number(parts.month)) : 31;
}

/** Gün / ay / yıl listeleri. Seçim yapılmamış alanlar boş metin olarak tutulur. */
export function BirthDateFields({ value, onChange, today }: Props) {
  const yearOptions = birthYearOptions(today);
  const dayOptions = Array.from({ length: dayCountFor(value) }, (_, index) => index + 1);

  // Ay/yıl değişince seçili gün o ayda yoksa (örn. 31 Nisan) günü sıfırla
  function update(next: BirthDateParts) {
    const dayIsTooBig = next.day !== "" && Number(next.day) > dayCountFor(next);
    onChange(dayIsTooBig ? { ...next, day: "" } : next);
  }

  return (
    <div className="date-fields" role="group" aria-labelledby="signup-birth-label">
      <select aria-label="Gün" value={value.day} onChange={(e) => update({ ...value, day: e.target.value })} required>
        <option value="" disabled>Gün</option>
        {dayOptions.map((day) => <option key={day} value={day}>{day}</option>)}
      </select>
      <select aria-label="Ay" value={value.month} onChange={(e) => update({ ...value, month: e.target.value })} required>
        <option value="" disabled>Ay</option>
        {MONTH_NAMES.map((name, index) => <option key={name} value={index + 1}>{name}</option>)}
      </select>
      <select aria-label="Yıl" value={value.year} onChange={(e) => update({ ...value, year: e.target.value })} required>
        <option value="" disabled>Yıl</option>
        {yearOptions.map((year) => <option key={year} value={year}>{year}</option>)}
      </select>
    </div>
  );
}
