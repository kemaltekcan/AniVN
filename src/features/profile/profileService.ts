import { toGender } from "../../domain/gender";
import type { Gender } from "../../domain/gender";
import { WRITING_BANNED_ERROR, WRITING_BANNED_MESSAGE } from "../../domain/moderation";
import type { Profile } from "../../domain/types";
import { supabase } from "../../lib/supabaseClient";

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from("profiles")
    .select("nick, display_name, bio, avatar_path, gender")
    .eq("id", userId)
    .single();
  if (error || !data) return null;
  return { nick: data.nick, displayName: data.display_name ?? "", bio: data.bio ?? "", avatarUrl: data.avatar_path ?? "", gender: toGender(data.gender) };
}

/** Nick değiştirilemediği için sadece ad, biyografi ve görsel bağlantısı gönderilir. Hata varsa Türkçe mesajı döndürür. */
export async function updateProfile(userId: string, profile: Pick<Profile, "displayName" | "bio" | "avatarUrl">): Promise<string | null> {
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: profile.displayName || null, bio: profile.bio, avatar_path: profile.avatarUrl || null })
    .eq("id", userId);
  if (!error) return null;
  return error.message === WRITING_BANNED_ERROR ? WRITING_BANNED_MESSAGE : "Profil kaydedilemedi. Tekrar dene.";
}

/** Cinsiyeti boş hesap için TEK SEFERLİK seçim; sonradan değiştirilemez. Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function setMyGender(gender: Gender): Promise<string | null> {
  const { error } = await supabase.rpc("set_my_gender", { p_gender: gender });
  if (!error) return null;
  return error.message === "already_set" ? "Cinsiyetin zaten seçilmiş, değiştirilemez." : "Cinsiyet kaydedilemedi. Tekrar dene.";
}
