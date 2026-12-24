import { useState } from "react";
import { CommentIcon } from "../../components/ui/icons";
import type { PersonSummary } from "../../domain/types";
import { useAppState } from "../../state/useAppState";
import { useMessageNavigation } from "../navigation/useMessageNavigation";
import { NewMessageDialog } from "./NewMessageDialog";
import { findConversationWith } from "./messagesService";

type Props = { person: PersonSummary };

// Başka bir kullanıcının profilindeki "Mesaj gönder" düğmesi: sohbet varsa açar, yoksa ilk mesaj penceresini gösterir.
export function MessageButton({ person }: Props) {
  const { userId } = useAppState();
  const { openConversation } = useMessageNavigation();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (isBusy) return;
    setIsBusy(true);
    setError(null);
    const result = await findConversationWith(userId, person.id);
    setIsBusy(false);
    if (result.error !== null) return setError(result.error);
    if (result.data) openConversation(result.data);
    else setIsDialogOpen(true);
  }

  return (
    <>
      <button type="button" className="btn btn--wide" onClick={handleClick} disabled={isBusy}>
        <CommentIcon size="1em" className="icon--inline" /> Mesaj gönder
      </button>
      {error && <p role="alert" className="error">{error}</p>}
      {isDialogOpen && (
        <NewMessageDialog
          recipient={person}
          onClose={() => setIsDialogOpen(false)}
          onStarted={(conversationId) => {
            setIsDialogOpen(false);
            openConversation(conversationId);
          }}
        />
      )}
    </>
  );
}
