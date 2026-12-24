import { useState } from "react";
import type { FormEvent } from "react";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { excerpt } from "../../domain/format";
import { profileTitle } from "../../domain/profile";
import { validateComment } from "../../domain/reactions";
import { MAX_COMMENT_LENGTH } from "../../domain/rules";
import type { ReactionTarget } from "../../domain/types";
import { useAppState } from "../../state/useAppState";
import { ModerationButton } from "../moderation/ModerationButton";
import { useModeration } from "../moderation/useModeration";
import { useProfileNavigation } from "../navigation/useProfileNavigation";
import { ReportButton } from "../reports/ReportButton";
import { useReactions } from "./useReactions";
import { CloseIcon, CommentIcon, HeartIcon } from "../../components/ui/icons";

const REMOVE_PREVIEW_LENGTH = 40;

type Props = {
  target: ReactionTarget;
  ownerId: string; // içeriği paylaşan kişi; kendi içeriğindeki her yorumu silebilir
};

export function ReactionBar({ target, ownerId }: Props) {
  const { userId } = useAppState();
  const { reactionsOf, toggleLike, addComment, removeComment } = useReactions();
  const { openProfile } = useProfileNavigation();
  const { isContentHidden } = useModeration();
  const reactions = reactionsOf(target);
  const commentKind = target.kind === "post" ? "post_comment" : "review_comment";
  const visibleComments = reactions.comments.filter((comment) => !isContentHidden(commentKind, comment.id));
  const [isCommentsOpen, setIsCommentsOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [commentIdToRemove, setCommentIdToRemove] = useState<string | null>(null);
  const commentToRemove = visibleComments.find((comment) => comment.id === commentIdToRemove);

  /** Bir işlem bitene kadar yenisi başlamaz; hata varsa gösterilir. */
  async function runAction(action: () => Promise<string | null>): Promise<boolean> {
    if (isBusy) return false;
    setIsBusy(true);
    const actionError = await action();
    setError(actionError);
    setIsBusy(false);
    return actionError === null;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    const validationError = validateComment(text);
    if (validationError) return setError(validationError);
    if (await runAction(() => addComment(target, text))) setDraft("");
  }

  async function handleConfirmRemove(commentId: string) {
    await runAction(() => removeComment(target, commentId));
    setCommentIdToRemove(null);
  }

  return (
    <div className="reactions">
      <div className="reactions__buttons">
        <button type="button" className={`btn btn--small ${reactions.isLikedByMe ? "btn--on" : ""}`} onClick={() => runAction(() => toggleLike(target))} aria-pressed={reactions.isLikedByMe}>
          <HeartIcon filled={reactions.isLikedByMe} size="1em" className="icon--inline" /> {reactions.likeCount}
        </button>
        <button type="button" className={`btn btn--small ${isCommentsOpen ? "btn--on" : ""}`} onClick={() => setIsCommentsOpen(!isCommentsOpen)} aria-expanded={isCommentsOpen}>
          <CommentIcon size="1em" className="icon--inline" /> {visibleComments.length}
        </button>
      </div>
      {!isCommentsOpen && error && <p role="alert" className="error">{error}</p>}

      {isCommentsOpen && (
        <div className="comments">
          {visibleComments.map((comment) => {
            const isMine = comment.author.id === userId;
            const canRemove = isMine || ownerId === userId;
            return (
              <div key={comment.id} className="comments__item">
                <span>{isMine ? <strong>Sen</strong> : <button type="button" className="link-button" onClick={() => openProfile(comment.author.id)}><strong>{profileTitle(comment.author)}</strong></button>} {comment.text}</span>
                <ModerationButton kind={commentKind} targetId={comment.id} ownerId={comment.author.id} subject="Bu yorumla" />
                <ReportButton kind={commentKind} targetId={comment.id} ownerId={comment.author.id} subject="Bu yorumu" />
                {canRemove && <button type="button" className="icon-button" onClick={() => setCommentIdToRemove(comment.id)} aria-label="Yorumu sil"><CloseIcon /></button>}
              </div>
            );
          })}
          <form className="comments__form" onSubmit={handleSubmit}>
            <input value={draft} maxLength={MAX_COMMENT_LENGTH} onChange={(e) => setDraft(e.target.value)} placeholder="Yorum yaz" aria-label="Yorum" />
            <button type="submit" className="btn btn--primary" disabled={isBusy}>Gönder</button>
          </form>
          {error && <p role="alert" className="error">{error}</p>}
        </div>
      )}

      {commentToRemove && (
        <ConfirmDialog
          message="Yorumu silmek istediğinize emin misiniz?"
          detail={`“${excerpt(commentToRemove.text, REMOVE_PREVIEW_LENGTH)}”`}
          cancelLabel="Vazgeçtim"
          confirmLabel="Evet, sil"
          onCancel={() => setCommentIdToRemove(null)}
          onConfirm={() => handleConfirmRemove(commentToRemove.id)}
        />
      )}
    </div>
  );
}
