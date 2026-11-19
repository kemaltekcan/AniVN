import { entriesWithReview } from "../../domain/library";
import { toPerson } from "../../domain/profile";
import { useAppState } from "../../state/useAppState";
import { LibraryStatusNotice } from "../library/LibraryStatusNotice";
import { useLibrary } from "../library/useLibrary";
import { ReviewList } from "./ReviewList";

type Props = { onEditReview: (entryId: string) => void };

// Kendi profilimizdeki incelemeler (düzenlenebilir).
export function ReviewsPanel({ onEditReview }: Props) {
  const { state, userId } = useAppState();
  const { status, entries, reload } = useLibrary();
  if (status !== "ready") return <LibraryStatusNotice status={status} onRetry={reload} />;

  return (
    <ReviewList
      entries={entriesWithReview(entries)}
      author={toPerson(userId, state.profile)}
      emptyMessage="Henüz inceleme yazmadın. Favorilerdeki bir eserin yanındaki kalem simgesine bas."
      onEditReview={onEditReview}
    />
  );
}
