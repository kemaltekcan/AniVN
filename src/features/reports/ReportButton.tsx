import { useState } from "react";
import { WarningIcon } from "../../components/ui/icons";
import type { ReportTargetKind } from "../../domain/types";
import { useAppState } from "../../state/useAppState";
import { ReportDialog } from "./ReportDialog";

type Props = {
  kind: ReportTargetKind;
  targetId: string;
  ownerId: string; // şikayet edilen şeyin sahibi; kendi içeriğimizde düğme görünmez
  subject: string; // örn. "Bu gönderiyi"
};

// Şikayet düğmesi (üçgen içinde ünlem); dokununca şikayet akışı açılır.
export function ReportButton({ kind, targetId, ownerId, subject }: Props) {
  const { userId } = useAppState();
  const [isOpen, setIsOpen] = useState(false);

  if (ownerId === userId) return null;

  return (
    <>
      <button type="button" className="icon-button" onClick={() => setIsOpen(true)} aria-label="Şikayet et" title="Şikayet et"><WarningIcon /></button>
      {isOpen && <ReportDialog kind={kind} targetId={targetId} subject={subject} onClose={() => setIsOpen(false)} />}
    </>
  );
}
