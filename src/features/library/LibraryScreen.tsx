import { useState } from "react";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { WORK_TYPES, WORK_TYPE_LABELS, entriesOfType } from "../../domain/library";
import type { WorkType } from "../../domain/types";
import { AddWorkForm } from "./AddWorkForm";
import { LibraryEntryCard } from "./LibraryEntryCard";
import { LibraryStatusNotice } from "./LibraryStatusNotice";
import { useLibrary } from "./useLibrary";

export function LibraryScreen() {
  const { status, entries: allEntries, reload, addEntry, removeEntry, togglePin } = useLibrary();
  const [type, setType] = useState<WorkType>("visual_novel");
  const [entryIdToRemove, setEntryIdToRemove] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const entries = entriesOfType(allEntries, type);
  const entryToRemove = allEntries.find((entry) => entry.id === entryIdToRemove);

  async function handleTogglePin(entryId: string) {
    setActionError(await togglePin(entryId));
  }

  async function handleConfirmRemove(entryId: string) {
    setActionError(await removeEntry(entryId));
    setEntryIdToRemove(null);
  }

  return (
    <>
      <h1>Listem</h1>
      <p className="muted">Öne çıkardıkların ve verdiğin yıldızlar önerilerde kullanılır.</p>

      <div className="type-tabs">
        {WORK_TYPES.map((workType) => (
          <button key={workType} type="button" aria-pressed={workType === type} onClick={() => setType(workType)}>
            {WORK_TYPE_LABELS[workType]}
          </button>
        ))}
      </div>

      <LibraryStatusNotice status={status} onRetry={reload} />
      {status === "ready" && (
        <>
          <AddWorkForm key={type + entries.length} type={type} entries={allEntries} onAdd={addEntry} />

          {actionError && <p role="alert" className="error">{actionError}</p>}
          {entries.length === 0 && <p className="muted">Bu türde henüz eser yok. Yukarıdan ekleyebilirsin.</p>}
          {entries.map((entry) => (
            <LibraryEntryCard
              key={entry.id}
              entry={entry}
              onTogglePin={() => handleTogglePin(entry.id)}
              onRequestRemove={() => setEntryIdToRemove(entry.id)}
            />
          ))}
        </>
      )}

      {entryToRemove && (
        <ConfirmDialog
          message={`“${entryToRemove.work.title}” listenden silinsin mi?`}
          cancelLabel="Vazgeçtim"
          confirmLabel="Evet, sil"
          onCancel={() => setEntryIdToRemove(null)}
          onConfirm={() => handleConfirmRemove(entryToRemove.id)}
        />
      )}
    </>
  );
}
