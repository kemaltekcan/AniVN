import type { PersonSummary } from "../../domain/types";
import { supabase } from "../../lib/supabaseClient";
import { failed, succeeded } from "../../lib/serviceResult";
import type { ServiceResult } from "../../lib/serviceResult";
import { PERSON_COLUMNS, mapPersonRow } from "../profile/personRows";
import type { PersonRow } from "../profile/personRows";

const SEARCH_RESULT_LIMIT = 20;
const FOLLOW_LIST_LIMIT = 200;
const UNIQUE_VIOLATION = "23505";

/** Nick içinde geçen metne göre kullanıcı arar (kendimiz hariç). term, toNickSearchTerm ile temizlenmiş olmalı. */
export async function searchPeopleByNick(term: string, currentUserId: string): Promise<ServiceResult<PersonSummary[]>> {
  // Nick'te alt çizgi olabilir; arama desenlerinde özel anlamı olduğu için kaçırılır.
  const pattern = `%${term.replace(/_/g, "\\_")}%`;
  const { data, error } = await supabase
    .from("profiles")
    .select(PERSON_COLUMNS)
    .ilike("nick", pattern)
    .neq("id", currentUserId)
    .order("nick")
    .limit(SEARCH_RESULT_LIMIT);
  if (error) return failed("Kullanıcılar aranamadı. Tekrar dene.");
  return succeeded((data as unknown as PersonRow[]).map(mapPersonRow));
}

/** Bir kullanıcının takip ettikleri ve takipçileri; sayılar listeden bağımsız toplam sayıdır. */
export type FollowLists = {
  following: PersonSummary[];
  followers: PersonSummary[];
  followingCount: number;
  followerCount: number;
};

type FollowSide = "following" | "followers";

function queryFollowSide(side: FollowSide, userId: string) {
  const isFollowing = side === "following";
  const ownColumn = isFollowing ? "follower_id" : "followed_id";
  const otherColumn = isFollowing ? "followed_id" : "follower_id";
  return supabase
    .from("follows")
    .select(`person:profiles!${otherColumn}(${PERSON_COLUMNS})`, { count: "exact" })
    .eq(ownColumn, userId)
    .order("created_at", { ascending: false })
    .limit(FOLLOW_LIST_LIMIT);
}

function peopleOf(data: unknown): PersonSummary[] {
  return (data as { person: PersonRow | null }[]).flatMap((row) => (row.person ? [mapPersonRow(row.person)] : []));
}

export async function fetchFollowLists(userId: string): Promise<ServiceResult<FollowLists>> {
  const [following, followers] = await Promise.all([queryFollowSide("following", userId), queryFollowSide("followers", userId)]);
  if (following.error || followers.error) return failed("Takip listeleri yüklenemedi.");

  return succeeded({
    following: peopleOf(following.data),
    followers: peopleOf(followers.data),
    followingCount: following.count ?? 0,
    followerCount: followers.count ?? 0,
  });
}

export async function fetchIsFollowing(followerId: string, followedId: string): Promise<ServiceResult<boolean>> {
  const { data, error } = await supabase
    .from("follows")
    .select("followed_id")
    .eq("follower_id", followerId)
    .eq("followed_id", followedId)
    .limit(1);
  if (error) return failed("Takip durumu yüklenemedi.");
  return succeeded((data as unknown[]).length > 0);
}

/** Zaten takip ediliyorsa hata sayılmaz. Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function followPerson(followedId: string): Promise<string | null> {
  const { error } = await supabase.from("follows").insert({ followed_id: followedId });
  return error && error.code !== UNIQUE_VIOLATION ? "Takip edilemedi. Tekrar dene." : null;
}

export async function unfollowPerson(followerId: string, followedId: string): Promise<string | null> {
  const { error } = await supabase.from("follows").delete().eq("follower_id", followerId).eq("followed_id", followedId);
  return error ? "Takip bırakılamadı. Tekrar dene." : null;
}

/** Beni takip eden kişiyi takipçilerimden çıkarır (aranızdaki ilişki de sona erer). Hata varsa Türkçe mesajı, yoksa null döndürür. */
export async function removeFollower(myId: string, followerId: string): Promise<string | null> {
  const { error } = await supabase.from("follows").delete().eq("follower_id", followerId).eq("followed_id", myId);
  return error ? "Takipçi çıkarılamadı. Tekrar dene." : null;
}

/** Takip ettiğim kişilerin kimlikleri (Keşfet'teki "Sadece takip ettiklerim" süzgeci için). */
export async function fetchFollowedIds(userId: string): Promise<ServiceResult<string[]>> {
  const { data, error } = await supabase.from("follows").select("followed_id").eq("follower_id", userId);
  if (error) return failed("Takip listesi yüklenemedi.");
  return succeeded((data as unknown as { followed_id: string }[]).map((row) => row.followed_id));
}
