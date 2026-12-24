import { useState } from "react";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { WORK_TYPES, WORK_TYPE_LABELS, entriesOfType } from "../../domain/library";
import type { WorkType } from "../../domain/types";
import { AddWorkForm } from "./AddWorkForm";
import { ReviewEditorDialog } from "../reviews/ReviewEditorDialog";
import { LibraryEntryDetails } from "./LibraryEntryDetails";
import { LibraryTile } from "./LibraryTile";
import { LibraryStatusNotice } from "./LibraryStatusNotice";
import { useLibrary } from "./useLibrary";

export function LibraryScreen() {
  const { status, entries: allEntries, reload, addEntry, removeEntry, togglePin, saveReview } = useLibrary();
  const [type, setType] = useState<WorkType>("visual_novel");
  const [entryIdToRemove, setEntryIdToRemove] = useState<string | null>(null);
  const [openEntryId, setOpenEntryId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const entries = entriesOfType(allEntries, type);
  const entryToRemove = allEntries.find((entry) => entry.id === entryIdToRemove);

  const openEntry = allEntries.find((entry) => entry.id === openEntryId);

  function openDetails(entryId: string | null) {
    setActionError(null);
    setOpenEntryId(entryId);
  }

  async function handleSave(entryId: string, review: string, stars: number) {
    const saveError = await saveReview(entryId, review, stars);
    if (!saveError) openDetails(null);
    return saveError;
  }

  async function handleTogglePin(entryId: string) {
    setActionError(await togglePin(entryId));
  }

  async function handleConfirmRemove(entryId: string) {
    setActionError(await removeEntry(entryId));
    setEntryIdToRemove(null);
    setOpenEntryId(null);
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

          {actionError && !openEntry && <p role="alert" className="error">{actionError}</p>}
          {entries.length === 0 && <p className="muted">Bu türde henüz eser yok. Yukarıdan ekleyebilirsin.</p>}
          <div className="library-grid">
            {entries.map((entry) => (
              <LibraryTile key={entry.id} entry={entry} onOpen={() => openDetails(entry.id)} />
            ))}
          </div>
        </>
      )}

      {openEntry && !entryToRemove && (
        <ReviewEditorDialog entry={openEntry} onCancel={() => openDetails(null)} onSave={(review, stars) => handleSave(openEntry.id, review, stars)}>
          <LibraryEntryDetails
            entry={openEntry}
            error={actionError}
            onTogglePin={() => handleTogglePin(openEntry.id)}
            onRequestRemove={() => setEntryIdToRemove(openEntry.id)}
          />
        </ReviewEditorDialog>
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
