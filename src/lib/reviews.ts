// Public reviews: everyone's ratings and written reviews of one comic series,
// movie or show, with likes and dislikes.
import { supabase } from "./supabase";
import type { Profile } from "../types";

export type ReviewTarget = { kind: "series"; id: string } | { kind: "movie" | "tv"; imdbId: string };
export type Vote = 1 | -1 | 0;

export interface Review {
  id: string;
  author: Profile;
  rating: number | null;
  text: string;
  at: string | null;
  likes: number;
  dislikes: number;
  myVote: Vote;
}

export interface Reviews {
  average: number | null;
  ratings: number;
  reviews: Review[];
  // false until 0020_review_votes.sql has been run.
  canVote: boolean;
}

interface Row {
  id: string;
  user_id: string;
  rating: number | null;
  review: string | null;
  updated_at?: string;
  reviewed_at?: string | null;
}

function db() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

const voteColumn = (target: ReviewTarget) => (target.kind === "series" ? "rating_id" : "watch_title_id");

// Other people's movies and shows only come back if their TV journal is public.
async function fetchRows(target: ReviewTarget): Promise<Row[]> {
  const query =
    target.kind === "series"
      ? db().from("ratings").select("id, user_id, rating, review, updated_at").eq("target_type", "series").eq("target_id", target.id)
      : db().from("watch_titles").select("*").eq("kind", target.kind).eq("imdb_id", target.imdbId);
  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Row[];
}

export async function fetchReviews(target: ReviewTarget, userId: string): Promise<Reviews> {
  const rows = await fetchRows(target);
  const rated = rows.filter((r) => r.rating);
  const written = rows.filter((r) => r.review?.trim());
  const summary = {
    average: rated.length ? rated.reduce((sum, r) => sum + r.rating!, 0) / rated.length : null,
    ratings: rated.length,
  };
  if (written.length === 0) return { ...summary, reviews: [], canVote: true };

  const column = voteColumn(target);
  const [people, votes] = await Promise.all([
    db().from("profiles").select("*").in("id", written.map((r) => r.user_id)),
    db().from("review_votes").select("*").in(column, written.map((r) => r.id)),
  ]);
  if (people.error) throw people.error;
  if (votes.error && !["42P01", "PGRST205"].includes(votes.error.code)) throw votes.error;
  const authors = new Map((people.data as Profile[]).map((p) => [p.id, p]));
  const cast = (votes.data ?? []) as { user_id: string; value: 1 | -1; rating_id: string; watch_title_id: string }[];

  const reviews = written.flatMap((row) => {
    const author = authors.get(row.user_id);
    // Muted and banned people's writing isn't shown to others.
    if (!author || (row.user_id !== userId && (author.is_muted || author.is_banned))) return [];
    const mine = cast.filter((v) => v[column] === row.id);
    return [
      {
        id: row.id,
        author,
        rating: row.rating,
        text: row.review!.trim(),
        at: row.updated_at ?? row.reviewed_at ?? null,
        likes: mine.filter((v) => v.value === 1).length,
        dislikes: mine.filter((v) => v.value === -1).length,
        myVote: (mine.find((v) => v.user_id === userId)?.value ?? 0) as Vote,
      },
    ];
  });
  // Best liked first, then newest.
  reviews.sort((a, b) => b.likes - b.dislikes - (a.likes - a.dislikes) || (b.at ?? "").localeCompare(a.at ?? ""));
  return { ...summary, reviews, canVote: !votes.error };
}

export async function setReviewVote(target: ReviewTarget, reviewId: string, userId: string, vote: Vote) {
  const column = voteColumn(target);
  const table = db().from("review_votes");
  const { error } = vote
    ? await table.upsert({ user_id: userId, [column]: reviewId, value: vote }, { onConflict: `user_id,${column}` })
    : await table.delete().eq("user_id", userId).eq(column, reviewId);
  if (error) throw error;
}
