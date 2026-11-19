import type { UserModerationStatus, WritingBan } from "../../domain/moderation";

/** my_ban_status() satırı. */
export type BanRow = { is_permanent: boolean; banned_until: string | null; reason: string };

/** moderation_user_status() satırı. */
export type UserStatusRow = {
  is_moderator: boolean;
  is_banned: boolean;
  is_permanent: boolean;
  banned_until: string | null;
  reason: string;
};

export function mapBanRow(row: BanRow): WritingBan {
  return { isPermanent: row.is_permanent, bannedUntil: row.banned_until ? Date.parse(row.banned_until) : null, reason: row.reason };
}

export function mapUserStatusRow(row: UserStatusRow): UserModerationStatus {
  const ban = row.is_banned ? mapBanRow(row) : null;
  return { isModerator: row.is_moderator, ban };
}
