import { SUGGESTED_PEOPLE_LIMIT, SUGGESTED_WORKS_LIMIT } from "../../domain/suggestions";
import type { SuggestedPerson, SuggestedWork } from "../../domain/suggestions";
import { supabase } from "../../lib/supabaseClient";
import { failed, succeeded } from "../../lib/serviceResult";
import type { ServiceResult } from "../../lib/serviceResult";
import { mapSuggestedPersonRow, mapSuggestedWorkRow } from "./suggestionRows";
import type { SuggestedPersonRow, SuggestedWorkRow } from "./suggestionRows";

/** Önerilecek kişiler. Sunucu sadece yetişkin kullanıcıya ve sadece yetişkin hesaplar için sonuç verir; her çağrıda liste değişir. */
export async function fetchSuggestedPeople(): Promise<ServiceResult<SuggestedPerson[]>> {
  const { data, error } = await supabase.rpc("suggested_people", { p_limit: SUGGESTED_PEOPLE_LIMIT });
  if (error) return failed("Kişi önerileri yüklenemedi.");
  return succeeded((data as unknown as SuggestedPersonRow[]).map(mapSuggestedPersonRow));
}

/** Önerilecek eserler (listemizde olmayanlar); her çağrıda liste değişir. */
export async function fetchSuggestedWorks(): Promise<ServiceResult<SuggestedWork[]>> {
  const { data, error } = await supabase.rpc("suggested_works", { p_limit: SUGGESTED_WORKS_LIMIT });
  if (error) return failed("Eser önerileri yüklenemedi.");
  return succeeded((data as unknown as SuggestedWorkRow[]).map(mapSuggestedWorkRow));
}
