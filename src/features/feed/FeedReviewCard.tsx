import { AuthorLine } from "../../components/AuthorLine";
import { SpoilerText } from "../../components/ui/SpoilerText";
import { WorkSummary } from "../../components/WorkSummary";
import type { FeedReview } from "../../domain/feed";
import { ModerationButton } from "../moderation/ModerationButton";
import { useModeration } from "../moderation/useModeration";
import { ReactionBar } from "../reactions/ReactionBar";
import { ReportButton } from "../reports/ReportButton";

export function FeedReviewCard({ review }: { review: FeedReview }) {
  const { entry, author } = review;
  const { isContentHidden } = useModeration();
  if (isContentHidden("review", entry.id)) return null;

  return (
    <article className="card">
      <AuthorLine author={author} timestamp={entry.reviewedAt} label="inceleme" action={<><ModerationButton kind="review" targetId={entry.id} ownerId={author.id} subject="Bu incelemeyle" /><ReportButton kind="review" targetId={entry.id} ownerId={author.id} subject="Bu incelemeyi" /></>} />
      <WorkSummary work={entry.work} stars={entry.stars} isPinned={entry.pinned} />
      <SpoilerText text={entry.review} />
      <ReactionBar target={{ kind: "review", entryId: entry.id }} ownerId={author.id} />
    </article>
  );
}
