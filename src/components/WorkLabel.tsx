import { WORK_TYPE_LABELS, describeWork } from "../domain/library";
import type { Work } from "../domain/types";
import { WorkCover } from "./ui/WorkCover";

// Eserin kapağı, adı ve türü; puansız. Gönderilerde, eser seçicide ve Keşfet süzgecinde ortak.
export function WorkLabel({ work }: { work: Work }) {
  return (
    <div className="work-label">
      <WorkCover title={work.title} coverUrl={work.coverUrl} />
      <div className="work-label__text">
        <strong>{work.title}</strong>
        <div>
          <span className="tag">{WORK_TYPE_LABELS[work.type]}</span>
          {describeWork(work) && <span className="muted">{describeWork(work)}</span>}
        </div>
      </div>
    </div>
  );
}
