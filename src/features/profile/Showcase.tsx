import type { ReactNode } from "react";
import { WorkCover } from "../../components/ui/WorkCover";
import { WORK_TYPE_LABELS } from "../../domain/library";
import { showcaseEntries } from "../../domain/showcase";
import type { LibraryEntry } from "../../domain/types";

type Props = {
  entries: LibraryEntry[];
  action?: ReactNode; // kendi profilimizde "Düzenle" düğmesi
};

// Profilin üstündeki kapak rafı. Eser yoksa hiç görünmez.
export function Showcase({ entries, action }: Props) {
  if (entries.length === 0) return null;

  return (
    <div className="showcase">
      <div className="showcase__header">
        <strong>Vitrin</strong>
        {action}
      </div>
      <ul className="showcase__grid">
        {showcaseEntries(entries).map((entry) => (
          <li key={entry.id}>
            <WorkCover title={entry.work.title} coverUrl={entry.work.coverUrl} />
            <span className="showcase__title">{entry.work.title}</span>
            <span className="tag">{WORK_TYPE_LABELS[entry.work.type]}</span>
            <span className="muted showcase__rating">★ {entry.stars}/10</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
