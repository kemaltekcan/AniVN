import { AuthorLine } from "../../components/AuthorLine";
import { WorkLabel } from "../../components/WorkLabel";
import type { Post } from "../../domain/types";
import { ModerationButton } from "../moderation/ModerationButton";
import { useModeration } from "../moderation/useModeration";
import { ReactionBar } from "../reactions/ReactionBar";
import { ReportButton } from "../reports/ReportButton";
import { PostImageView } from "./PostImageView";
import { CloseIcon } from "../../components/ui/icons";

type Props = {
  post: Post;
  onRequestRemove?: () => void; // verilmezse silme butonu görünmez (Keşfet'te)
  onRequestRemoveImage?: () => void; // verilmezse "Görseli kaldır" görünmez (Keşfet'te)
};

export function PostCard({ post, onRequestRemove, onRequestRemoveImage }: Props) {
  const { isContentHidden } = useModeration();
  if (isContentHidden("post", post.id)) return null;

  return (
    <article className="card">
      <AuthorLine
        author={post.author}
        timestamp={post.createdAt}
        action={onRequestRemove
          ? <button type="button" className="icon-button" onClick={onRequestRemove} aria-label="Gönderiyi sil"><CloseIcon /></button>
          : <>
              <ModerationButton kind="post" targetId={post.id} ownerId={post.author.id} subject="Bu gönderiyle" />
              <ReportButton kind="post" targetId={post.id} ownerId={post.author.id} subject="Bu gönderiyi" />
            </>}
      />
      <p className="post__text">{post.text}</p>
      {post.work && <div className="post__work"><WorkLabel work={post.work} /></div>}
      {post.image && <PostImageView image={post.image} onRequestRemove={onRequestRemoveImage} />}
      <ReactionBar target={{ kind: "post", postId: post.id }} ownerId={post.author.id} />
    </article>
  );
}
