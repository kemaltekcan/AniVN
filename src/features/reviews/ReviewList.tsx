import { AuthorLine } from "../../components/AuthorLine";
import { SpoilerText } from "../../components/ui/SpoilerText";
import { PencilIcon } from "../../components/ui/icons";
import { WorkSummary } from "../../components/WorkSummary";
import type { LibraryEntry, PersonSummary } from "../../domain/types";
import { ModerationButton } from "../moderation/ModerationButton";
import { useModeration } from "../moderation/useModeration";
import { ReactionBar } from "../reactions/ReactionBar";
import { ReportButton } from "../reports/ReportButton";

type Props = {
  entries: LibraryEntry[]; // sadece incelemesi olanlar
  author: PersonSummary; // incelemeleri yazan kişi
  emptyMessage: string;
  onEditReview?: (entryId: string) => void; // sadece kendi incelemelerimizde verilir
};

// Bir kişinin incelemeleri: kendi profilimizde de başkasının profilinde de aynı görünür.
export function ReviewList({ entries, author, emptyMessage, onEditReview }: Props) {
  const { isContentHidden } = useModeration();
  const visibleEntries = entries.filter((entry) => !isContentHidden("review", entry.id));
  if (visibleEntries.length === 0) return <p className="muted">{emptyMessage}</p>;

  return (
    <>
      {visibleEntries.map((entry) => (
        <article key={entry.id} className="card">
          <AuthorLine
            author={author}
            timestamp={entry.reviewedAt}
            action={onEditReview
              ? <button type="button" className="icon-button" onClick={() => onEditReview(entry.id)} aria-label={`${entry.work.title} incelemesini düzenle`}><PencilIcon /></button>
              : <>
                  <ModerationButton kind="review" targetId={entry.id} ownerId={author.id} subject="Bu incelemeyle" />
                  <ReportButton kind="review" targetId={entry.id} ownerId={author.id} subject="Bu incelemeyi" />
                </>}
          />
          <WorkSummary work={entry.work} stars={entry.stars} isPinned={entry.pinned} />
          <SpoilerText text={entry.review} />
          <ReactionBar target={{ kind: "review", entryId: entry.id }} ownerId={author.id} />
        </article>
      ))}
    </>
  );
}
