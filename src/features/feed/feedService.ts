import { FEED_LIMIT, buildFeed, rangeStart } from "../../domain/feed";
import type { FeedFilter, FeedItem } from "../../domain/feed";
import { reactionKey } from "../../domain/reactions";
import type { ReactionsByKey } from "../../domain/types";
import { supabase } from "../../lib/supabaseClient";
import { failed, succeeded } from "../../lib/serviceResult";
import type { ServiceResult } from "../../lib/serviceResult";
import { LIBRARY_COLUMNS } from "../library/libraryService";
import { collectPostReactions, mapPostRow } from "../posts/postRows";
import type { PostRow } from "../posts/postRows";
import { POST_COLUMNS } from "../posts/postsService";
import { fetchFollowedIds } from "../people/peopleService";
import { PERSON_COLUMNS } from "../profile/personRows";
import { mapFeedReviewRow } from "./feedRows";
import type { FeedReviewRow, MappedFeedReview } from "./feedRows";

const FEED_REVIEW_COLUMNS = `${LIBRARY_COLUMNS}, user_id, author:profiles!user_id(${PERSON_COLUMNS})`;

/** Ekranda gösterilecek paylaşımlar (en fazla FEED_LIMIT) ve yalnızca bunların beğeni/yorumları. */
export type LoadedFeed = { items: FeedItem[]; reactions: ReactionsByKey };

function isMapped(review: MappedFeedReview | null): review is MappedFeedReview {
  return review !== null;
}

function reactionKeyOf(item: FeedItem): string {
  return item.kind === "post"
    ? reactionKey({ kind: "post", postId: item.post.id })
    : reactionKey({ kind: "review", entryId: item.review.entry.id });
}

/**
 * Keşfet akışı. Süzgeç (eser, zaman aralığı, takip edilenler) sunucu sorgusunda uygulanır.
 * Her türden en yeni FEED_LIMIT kadar çekilir, birleştirilip en yeni FEED_LIMIT kadarı gösterilir.
 * İncelemeler "inceleme zamanı"na göre sıralanır; düzenlenen inceleme zamanı yenilendiği için yeniden üste çıkar.
 */
export async function fetchFeed(currentUserId: string, { workId, range, isFollowedOnly }: FeedFilter): Promise<ServiceResult<LoadedFeed>> {
  let postsQuery = supabase.from("posts").select(POST_COLUMNS).order("created_at", { ascending: false }).limit(FEED_LIMIT);
  let reviewsQuery = supabase.from("library_entries").select(FEED_REVIEW_COLUMNS).neq("review", "").order("reviewed_at", { ascending: false }).limit(FEED_LIMIT);
  if (workId) {
    postsQuery = postsQuery.eq("work_id", workId);
    reviewsQuery = reviewsQuery.eq("work_id", workId);
  }

  const since = rangeStart(range, Date.now());
  if (since) {
    postsQuery = postsQuery.gte("created_at", since);
    reviewsQuery = reviewsQuery.gte("reviewed_at", since);
  }
  if (isFollowedOnly) {
    const followed = await fetchFollowedIds(currentUserId);
    if (followed.error !== null) return failed(followed.error);
    postsQuery = postsQuery.in("user_id", followed.data);
    reviewsQuery = reviewsQuery.in("user_id", followed.data);
  }

  const [postsResult, reviewsResult] = await Promise.all([postsQuery, reviewsQuery]);
  if (postsResult.error || reviewsResult.error) return failed("Paylaşımlar yüklenemedi.");

  const mappedPosts = (postsResult.data as unknown as PostRow[]).map((row) => mapPostRow(row, currentUserId));
  const mappedReviews = (reviewsResult.data as unknown as FeedReviewRow[]).map((row) => mapFeedReviewRow(row, currentUserId)).filter(isMapped);

  const allReactions: ReactionsByKey = {
    ...collectPostReactions(mappedPosts),
    ...Object.fromEntries(mappedReviews.map(({ review, reactions }) => [reactionKey({ kind: "review", entryId: review.entry.id }), reactions])),
  };

  const items = buildFeed(mappedPosts.map(({ post }) => post), mappedReviews.map(({ review }) => review));
  const reactions: ReactionsByKey = {};
  for (const item of items) reactions[reactionKeyOf(item)] = allReactions[reactionKeyOf(item)];
  return succeeded({ items, reactions });
}
