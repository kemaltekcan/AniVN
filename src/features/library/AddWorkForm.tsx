import { useState } from "react";
import type { FormEvent } from "react";
import { StarRating } from "../../components/ui/StarRating";
import { WorkCover } from "../../components/ui/WorkCover";
import { WorkSummary } from "../../components/WorkSummary";
import { WORK_TYPE_LABELS, describeWork, toSearchTerm, validateNewEntry } from "../../domain/library";
import { MAX_REVIEW_LENGTH } from "../../domain/rules";
import type { LibraryEntry, NewEntryInput, Work, WorkType } from "../../domain/types";
import { useWorkSearch } from "./useWorkSearch";
import { PinIcon } from "../../components/ui/icons";

type Props = {
  type: WorkType;
  entries: LibraryEntry[];
  onAdd: (input: NewEntryInput) => Promise<string | null>; // hata mesajı ya da null
};

export function AddWorkForm({ type, entries, onAdd }: Props) {
  const [query, setQuery] = useState("");
  const [selectedWork, setSelectedWork] = useState<Work | null>(null);
  const [stars, setStars] = useState(0);
  const [pinned, setPinned] = useState(false);
  const [review, setReview] = useState("");
  const [startedOn, setStartedOn] = useState("");
  const [finishedOn, setFinishedOn] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const search = useWorkSearch(type, query, entries);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!selectedWork || isSaving) return;
    const input: NewEntryInput = { workId: selectedWork.id, stars, pinned, review: review.trim(), startedOn, finishedOn };
    const validationError = validateNewEntry(input);
    if (validationError) return setError(validationError);

    setIsSaving(true);
    const addError = await onAdd(input);
    // Başarılıysa liste değişir ve bu form yeniden oluşturulur; sadece hatada burada kalırız.
    if (addError) {
      setError(addError);
      setIsSaving(false);
    }
  }

  if (!selectedWork) {
    const isTyping = toSearchTerm(query) !== ""; // sonuçlar ancak yazınca açılır, sayfa rahat kaysın
    return (
      <div className="card">
        <label htmlFor="work-search">{WORK_TYPE_LABELS[type]} ara</label>
        <input id="work-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Katalogda ara" autoComplete="off" />
        {search.isCatalogEmpty && <p className="muted">Bu tür için katalog henüz hazır değil.</p>}
        {isTyping && (
          <>
            {search.hasFailed && <p role="alert" className="error">Katalog aranamadı. Tekrar dene.</p>}
            {!search.isCatalogEmpty && !search.hasFailed && search.isSearching && search.works.length === 0 && <p className="muted">Aranıyor…</p>}
            {!search.isCatalogEmpty && !search.hasFailed && !search.isSearching && search.works.length === 0 && <p className="muted">Katalogda bulunamadı.</p>}
            <div className="search-results">
              {search.works.map((work) => (
                <button key={work.id} type="button" className="search-result" onClick={() => setSelectedWork(work)}>
                  <WorkCover title={work.title} coverUrl={work.coverUrl} />
                  <span><strong>{work.title}</strong> {describeWork(work) && <span className="muted">{describeWork(work)}</span>}</span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <div className="panel-row">
        <WorkSummary work={selectedWork} stars={stars} isPinned={pinned} />
        <button type="button" className="btn btn--gray" onClick={() => setSelectedWork(null)}>Vazgeç</button>
      </div>

      <label>Puan</label>
      <StarRating value={stars} onChange={setStars} />

      <label className="checkbox-label">
        <input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} /> <PinIcon size="1em" className="icon--inline" /> Öne çıkar
      </label>
      <p className="muted">Puanın düşük olsa bile listenin en üstünde görünür ve eşleşmelerde bu eseri okuyanlar sana önerilir.</p>

      <label htmlFor="review">Düşüncelerin <span className="muted">(opsiyonel)</span></label>
      <textarea id="review" value={review} maxLength={MAX_REVIEW_LENGTH} onChange={(e) => setReview(e.target.value)} placeholder="Bu eser hakkında ne düşünüyorsun?" />
      <p className="muted">Yazarsan inceleme olarak profilinde ve Keşfet’te paylaşılır.</p>

      <div className="date-row">
        <div>
          <label htmlFor="started">Başlama tarihi <span className="muted">(opsiyonel)</span></label>
          <input id="started" type="date" value={startedOn} onChange={(e) => setStartedOn(e.target.value)} />
        </div>
        <div>
          <label htmlFor="finished">Bitirme tarihi <span className="muted">(opsiyonel)</span></label>
          <input id="finished" type="date" value={finishedOn} onChange={(e) => setFinishedOn(e.target.value)} />
        </div>
      </div>

      {error && <p role="alert" className="error">{error}</p>}
      <button type="submit" className="btn btn--primary btn--wide" disabled={isSaving}>{isSaving ? "Ekleniyor…" : "Ekle"}</button>
    </form>
  );
}
