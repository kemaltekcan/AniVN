import { useState } from "react";
import { ShieldIcon } from "../../components/ui/icons";
import type { ModerationKind } from "../../domain/moderation";
import { useAppState } from "../../state/useAppState";
import { ModerationDialog } from "./ModerationDialog";
import { useModeration } from "./useModeration";

type Props = {
  kind: ModerationKind;
  targetId: string;
  ownerId: string; // içeriğin sahibi; kendi içeriğimizde düğme görünmez
  subject: string; // örn. "Bu gönderiye"
  onApplied?: () => void;
};

// Moderasyon düğmesi (kalkan); sadece moderatörlere görünür. Gerçek yetki kontrolü sunucuda yapılır.
export function ModerationButton({ kind, targetId, ownerId, subject, onApplied }: Props) {
  const { userId } = useAppState();
  const { isModerator } = useModeration();
  const [isOpen, setIsOpen] = useState(false);

  if (!isModerator || ownerId === userId) return null;

  return (
    <>
      <button type="button" className="icon-button" onClick={() => setIsOpen(true)} aria-label="Moderasyon" title="Moderasyon"><ShieldIcon /></button>
      {isOpen && <ModerationDialog kind={kind} targetId={targetId} ownerId={ownerId} subject={subject} onClose={() => setIsOpen(false)} onApplied={onApplied} />}
    </>
  );
}
