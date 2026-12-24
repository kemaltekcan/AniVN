import { WORK_TYPE_LABELS, describeWork } from "../domain/library";
import type { Work } from "../domain/types";
import { StarRating } from "./ui/StarRating";
import { WorkCover } from "./ui/WorkCover";
import { PinIcon } from "./ui/icons";

type Props = {
  work: Work;
  stars: number;
  isPinned?: boolean;
};

// Eser kapağı, adı, türü ve yıldızları: listede, favorilerde ve incelemelerde ortak.
export function WorkSummary({ work, stars, isPinned = false }: Props) {
  return (
    <div className="work-summary">
      <WorkCover title={work.title} coverUrl={work.coverUrl} />
      <div className="work-summary__text">
        <strong>{work.title}</strong>
        <div>
          <span className="tag">{WORK_TYPE_LABELS[work.type]}</span>
          {describeWork(work) && <span className="muted">{describeWork(work)}</span>}
          {isPinned && <span className="tag tag--accent"><PinIcon size="1em" className="icon--inline" /> Öne çıkan</span>}
        </div>
        <StarRating value={stars} />
      </div>
    </div>
  );
}
