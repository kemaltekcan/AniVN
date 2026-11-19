import type { LibraryEntry, PersonSummary, Post } from "./types";

/** Başkasının (ya da kendinin) paylaştığı inceleme: eser kaydı ve yazan kişi. */
export type FeedReview = {
  entry: LibraryEntry;
  author: PersonSummary;
};

/** Keşfet tek seferde en fazla bu kadar paylaşım gösterir (internet kullanımını sınırlamak için). */
export const FEED_LIMIT = 100;

export type FeedItem =
  | { kind: "post"; post: Post; at: number }
  | { kind: "review"; review: FeedReview; at: number };

/** Keşfet akışı: gönderiler ve incelemeler (düzenlenen incelemeler yeni zamanıyla), en yeni başta; en fazla FEED_LIMIT kadar. */
export function buildFeed(posts: Post[], reviews: FeedReview[]): FeedItem[] {
  const postItems: FeedItem[] = posts.map((post) => ({ kind: "post", post, at: post.createdAt }));
  const reviewItems: FeedItem[] = reviews.map((review) => ({ kind: "review", review, at: review.entry.reviewedAt }));
  return [...postItems, ...reviewItems].sort((a, b) => b.at - a.at).slice(0, FEED_LIMIT);
}
