import type { PersonSummary } from "../../domain/types";
import { supabase } from "../../lib/supabaseClient";
import { failed, succeeded } from "../../lib/serviceResult";
import type { ServiceResult } from "../../lib/serviceResult";
import { mapPersonRow } from "../profile/personRows";

// Veritabanı fonksiyonunun fırlattığı hata metinleri ve kullanıcıya gösterilecek karşılıkları.
const BLOCK_ERROR_TEXTS: Record<string, string> = {
  cannot_block_self: "Kendini engelleyemezsin.",
  not_found: "Kişi bulunamadı.",
};

/** Kişiyi engeller; mevcut takipler iki yönde silinir. Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function blockUser(userId: string): Promise<string | null> {
  const { error } = await supabase.rpc("block_user", { p_user_id: userId });
  if (!error) return null;
  return BLOCK_ERROR_TEXTS[error.message] ?? "Engellenemedi. Tekrar dene.";
}

/** Engeli kaldırır; silinen takipler geri gelmez. Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function unblockUser(userId: string): Promise<string | null> {
  const { error } = await supabase.rpc("unblock_user", { p_user_id: userId });
  return error ? "Engel kaldırılamadı. Tekrar dene." : null;
}

type BlockedUserRow = { user_id: string; nick: string; display_name: string | null; avatar_path: string | null };

/** Engellediğim kişiler, en son engellediğim üstte. */
export async function fetchBlockedUsers(): Promise<ServiceResult<PersonSummary[]>> {
  const { data, error } = await supabase.rpc("my_blocked_users");
  if (error) return failed("Engellediklerin yüklenemedi.");
  const rows = data as unknown as BlockedUserRow[];
  return succeeded(rows.map((row) => mapPersonRow({ id: row.user_id, nick: row.nick, display_name: row.display_name, avatar_path: row.avatar_path })));
}
