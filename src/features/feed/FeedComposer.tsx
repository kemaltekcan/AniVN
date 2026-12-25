import { useState } from "react";
import { PostComposer } from "../posts/PostComposer";
import { usePosts } from "../posts/usePosts";

type Props = { onPosted: () => void };

// Keşfet'in üstündeki küçük "Ne düşünüyorsun?" kutusu; dokununca tam gönderi formu açılır.
export function FeedComposer({ onPosted }: Props) {
  const { addPost, removePostImage } = usePosts();
  const [isOpen, setIsOpen] = useState(false);

  async function handleSubmit(...args: Parameters<typeof addPost>) {
    const outcome = await addPost(...args);
    if (outcome.kind === "added") {
      setIsOpen(false);
      onPosted();
    }
    return outcome;
  }

  if (!isOpen) {
    return <button type="button" className="card feed-composer-prompt muted" onClick={() => setIsOpen(true)}>Ne düşünüyorsun?</button>;
  }

  return (
    <>
      <PostComposer onSubmit={handleSubmit} onRemoveImage={removePostImage} autoFocus />
      <button type="button" className="link-button" onClick={() => setIsOpen(false)}>Kapat</button>
    </>
  );
}
