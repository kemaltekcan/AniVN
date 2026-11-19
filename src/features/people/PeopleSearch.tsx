import { useState } from "react";
import { PersonRow } from "../../components/PersonRow";
import { MIN_NICK_SEARCH_LENGTH } from "../../domain/people";
import { useProfileNavigation } from "../navigation/useProfileNavigation";
import { usePeopleSearch } from "./usePeopleSearch";

// Nick ile kullanıcı arama kutusu; bir sonuca dokununca o kişinin profili açılır.
export function PeopleSearch() {
  const [query, setQuery] = useState("");
  const { openProfile } = useProfileNavigation();
  const search = usePeopleSearch(query);

  return (
    <div className="card">
      <label htmlFor="people-search">Kullanıcı ara</label>
      <input id="people-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="@nick" autoComplete="off" autoCapitalize="none" />
      {query !== "" && !search.isSearchable && <p className="muted">En az {MIN_NICK_SEARCH_LENGTH} karakter yaz.</p>}
      {search.isSearching && <p className="muted">Aranıyor…</p>}
      {search.hasFailed && <p role="alert" className="error">Kullanıcılar aranamadı. Tekrar dene.</p>}
      {search.isSearchable && !search.isSearching && !search.hasFailed && search.people.length === 0 && <p className="muted">Kullanıcı bulunamadı.</p>}
      {search.people.map((person) => (
        <PersonRow key={person.id} person={person} onSelect={(selected) => openProfile(selected.id)} />
      ))}
    </div>
  );
}
