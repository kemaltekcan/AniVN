import { LoadStatusNotice } from "../../components/LoadStatusNotice";
import { WorkLabel } from "../../components/WorkLabel";
import { describeWorkReason, interleaveSuggestions } from "../../domain/suggestions";
import { PeopleSearch } from "../people/PeopleSearch";
import { SuggestedPersonCard } from "./SuggestedPersonCard";
import { useSuggestions } from "./useSuggestions";

// Öneriler sekmesi: kullanıcı arama ve 3 eser, 3 kişi sırasıyla karışık öneriler (kişi önerisi sadece yetişkin hesaplar için).
// Sekmeye her girişte ya da "Yenile"ye basınca öneriler değişir.
export function SuggestionsScreen() {
  const suggestions = useSuggestions();
  const items = interleaveSuggestions(suggestions.works, suggestions.people);

  return (
    <>
      <h1>Öneriler</h1>
      <PeopleSearch />
      <LoadStatusNotice status={suggestions.status} loadingMessage="Öneriler yükleniyor…" failedMessage="Öneriler yüklenemedi." onRetry={suggestions.reload} />

      {suggestions.status === "ready" && (
        <>
          <button type="button" className="btn btn--small btn--blue" onClick={suggestions.reload}>Yenile</button>
          {items.length === 0 && <p className="muted">Henüz öneri yok. Listene eser ekledikçe ve daha çok kişi katıldıkça öneriler gelişir.</p>}
          {items.map((item) => item.kind === "work" ? (
            <div key={`work-${item.suggestion.work.id}`} className="card card--gray">
              <WorkLabel work={item.suggestion.work} />
              <p className="muted">{describeWorkReason(item.suggestion)}</p>
            </div>
          ) : (
            <SuggestedPersonCard key={`person-${item.suggestion.person.id}`} suggestion={item.suggestion} onFollowed={suggestions.removePerson} />
          ))}
        </>
      )}
    </>
  );
}
