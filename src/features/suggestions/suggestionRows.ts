import { toGender } from "../../domain/gender";
import type { SuggestedPerson, SuggestedWork } from "../../domain/suggestions";
import type { WorkType } from "../../domain/types";
import { mapWorkRow } from "../library/libraryRows";
import type { WorkRow } from "../library/libraryRows";
import { mapPersonRow } from "../profile/personRows";

// suggested_people() fonksiyonundan gelen satır (sütun adları SQL'deki gibi).
export type SuggestedPersonRow = {
  person_id: string;
  person_nick: string;
  person_display_name: string | null;
  person_avatar_path: string | null;
  person_gender: string | null;
  shared_count: number;
  shared_works: WorkRow[];
};

// suggested_works() fonksiyonundan gelen satır.
export type SuggestedWorkRow = {
  work_id: string;
  work_title: string;
  work_type: WorkType;
  release_year: number | null;
  anime_format: WorkRow["anime_format"];
  cover_url: string | null;
  fan_count: number;
  similar_fan_count: number;
  taste_score: number;
};

export function mapSuggestedPersonRow(row: SuggestedPersonRow): SuggestedPerson {
  return {
    person: mapPersonRow({ id: row.person_id, nick: row.person_nick, display_name: row.person_display_name, avatar_path: row.person_avatar_path }),
    gender: toGender(row.person_gender),
    sharedCount: row.shared_count,
    sharedWorks: row.shared_works.map(mapWorkRow),
  };
}

export function mapSuggestedWorkRow(row: SuggestedWorkRow): SuggestedWork {
  return {
    work: mapWorkRow({
      id: row.work_id,
      title: row.work_title,
      type: row.work_type,
      release_year: row.release_year,
      anime_format: row.anime_format,
      cover_url: row.cover_url,
    }),
    fanCount: row.fan_count,
    similarFanCount: row.similar_fan_count,
  };
}
