import type { PersonSummary, Profile } from "./types";

/** Büyük yazıyla görünen ad: kullanıcı adı, yoksa @nick. */
export function profileTitle(profile: Pick<Profile, "nick" | "displayName">): string {
  if (profile.displayName) return profile.displayName;
  return profile.nick ? `@${profile.nick}` : "İsimsiz";
}

/** Kendi profilimizi, başkalarının listelerinde görünen kısa kişi bilgisine çevirir. */
export function toPerson(userId: string, profile: Profile): PersonSummary {
  return { id: userId, nick: profile.nick, displayName: profile.displayName, avatarUrl: profile.avatarUrl };
}
