import type { PersonSummary } from "../../domain/types";

// Başka bir kullanıcının listelerde görünen kısa bilgisi: veritabanından gelen satır ve sorgu parçası.
export type PersonRow = {
  id: string;
  nick: string;
  display_name: string | null;
  avatar_path: string | null;
};

export const PERSON_COLUMNS = "id, nick, display_name, avatar_path";

export function mapPersonRow(row: PersonRow): PersonSummary {
  return { id: row.id, nick: row.nick, displayName: row.display_name ?? "", avatarUrl: row.avatar_path ?? "" };
}

/** Profil bilgisi gelmezse (örn. kullanıcı silinmişse) gösterilecek boş kişi; arayüzde "İsimsiz" görünür. */
export function unknownPerson(id: string): PersonSummary {
  return { id, nick: "", displayName: "", avatarUrl: "" };
}
