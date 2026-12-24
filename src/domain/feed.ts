import type { LibraryEntry, PersonSummary, Post } from "./types";

/** Başkasının (ya da kendinin) paylaştığı inceleme: eser kaydı ve yazan kişi. */
export type FeedReview = {
  entry: LibraryEntry;
  author: PersonSummary;
};

/** Keşfet tek seferde en fazla bu kadar paylaşım gösterir (internet kullanımını sınırlamak için). */
export const FEED_LIMIT = 100;

export const FEED_RANGES = ["all", "week", "month"] as const;
export type FeedRange = (typeof FEED_RANGES)[number];
export const FEED_RANGE_LABELS: Record<FeedRange, string> = { all: "Tümü", week: "Son 7 gün", month: "Son 1 ay" };
const RANGE_DAYS: Record<FeedRange, number | null> = { all: null, week: 7, month: 30 };
const DAY_MS = 24 * 60 * 60 * 1000;

export type FeedFilter = { workId: string | null; range: FeedRange; isFollowedOnly: boolean };

/** Zaman süzgecinin başlangıç anı (ISO); "Tümü" için null. */
export function rangeStart(range: FeedRange, now: number): string | null {
  const days = RANGE_DAYS[range];
  return days === null ? null : new Date(now - days * DAY_MS).toISOString();
}

export type FeedItem =
  | { kind: "post"; post: Post; at: number }
  | { kind: "review"; review: FeedReview; at: number };

/** Keşfet akışı: gönderiler ve incelemeler (düzenlenen incelemeler yeni zamanıyla), en yeni başta; en fazla FEED_LIMIT kadar. */
export function buildFeed(posts: Post[], reviews: FeedReview[]): FeedItem[] {
  const postItems: FeedItem[] = posts.map((post) => ({ kind: "post", post, at: post.createdAt }));
  const reviewItems: FeedItem[] = reviews.map((review) => ({ kind: "review", review, at: review.entry.reviewedAt }));
  return [...postItems, ...reviewItems].sort((a, b) => b.at - a.at).slice(0, FEED_LIMIT);
}
