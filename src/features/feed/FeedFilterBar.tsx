import { useState } from "react";
import { FilterIcon, BookIcon } from "../../components/ui/icons";
import { FEED_RANGES, FEED_RANGE_LABELS } from "../../domain/feed";
import type { FeedRange } from "../../domain/feed";

type Props = {
  hasWork: boolean;
  range: FeedRange;
  isFollowedOnly: boolean;
  onPickWork: () => void;
  onRangeChange: (range: FeedRange) => void;
  onFollowedOnlyChange: (isFollowedOnly: boolean) => void;
};

// Keşfet'in iki küçük süzgeç düğmesi: esere göre ve zaman / takip.
export function FeedFilterBar({ hasWork, range, isFollowedOnly, onPickWork, onRangeChange, onFollowedOnlyChange }: Props) {
  const [isOpen, setIsOpen] = useState(false);
  const isFiltered = range !== "all" || isFollowedOnly;

  return (
    <>
      <div className="feed-filters">
        <button type="button" className={`btn btn--small ${hasWork ? "btn--on" : ""}`} onClick={onPickWork}>
          <BookIcon size="1em" className="icon--inline" /> Eser
        </button>
        <button type="button" className={`btn btn--small ${isFiltered ? "btn--on" : ""}`} aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
          <FilterIcon size="1em" className="icon--inline" /> Filtrele
        </button>
      </div>
      {isOpen && (
        <div className="feed-filters feed-filters--options">
          {FEED_RANGES.map((option) => (
            <button key={option} type="button" className={`btn btn--small ${option === range ? "btn--on" : ""}`} aria-pressed={option === range} onClick={() => onRangeChange(option)}>
              {FEED_RANGE_LABELS[option]}
            </button>
          ))}
          <button type="button" className={`btn btn--small ${isFollowedOnly ? "btn--on" : ""}`} aria-pressed={isFollowedOnly} onClick={() => onFollowedOnlyChange(!isFollowedOnly)}>
            Sadece takip ettiklerim
          </button>
        </div>
      )}
    </>
  );
}
