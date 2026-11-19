import { BAN_DURATIONS } from "../../domain/moderation";
import type { BanDuration } from "../../domain/moderation";

type Props = {
  isEnabled: boolean;
  duration: BanDuration;
  onToggle: (isEnabled: boolean) => void;
  onDurationChange: (duration: BanDuration) => void;
};

// "Yazma yasağı koy" kutusu ve açılınca süre seçimi.
export function BanOptions({ isEnabled, duration, onToggle, onDurationChange }: Props) {
  return (
    <>
      <label className="report-reason">
        <input type="checkbox" checked={isEnabled} onChange={(e) => onToggle(e.target.checked)} />
        Yazma yasağı koy
      </label>
      {isEnabled && (
        <select value={duration} onChange={(e) => onDurationChange(e.target.value as BanDuration)} aria-label="Yasak süresi">
          {BAN_DURATIONS.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
        </select>
      )}
    </>
  );
}
