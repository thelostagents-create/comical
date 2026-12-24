// Private blurbs. Their text lives in private_blurbs, which only the writer can
// read, while the rating or title others can see keeps an empty review.
import { supabase } from "./supabase";

export type BlurbColumn = "rating_id" | "watch_title_id";

export interface PrivateBlurb {
  review: string;
  updated_at: string;
}

function db() {
  if (!supabase) throw new Error("Supabase is not configured.");
  return supabase;
}

// The table is missing until 0021_private_blurbs.sql has been run.
const missing = (error: { code?: string }) => ["42P01", "PGRST205"].includes(error.code ?? "");

function fail(error: { code?: string; message: string }): never {
  if (missing(error)) {
    throw new Error("Private blurbs aren't set up yet: run 0021_private_blurbs.sql in Supabase.");
  }
  throw new Error(error.message);
}

// Keyed by rating or title id. Comes back empty for anyone else's.
export async function fetchPrivateBlurbs(userId: string, column: BlurbColumn) {
  const { data, error } = await db().from("private_blurbs").select("*").eq("user_id", userId);
  if (error && !missing(error)) fail(error);
  const rows = (data ?? []) as (PrivateBlurb & Record<BlurbColumn, string | null>)[];
  return new Map(rows.flatMap((row) => (row[column] ? [[row[column]!, row as PrivateBlurb] as const] : [])));
}

// Call before clearing a public review, so nothing is lost if private isn't set up.
export async function checkPrivateBlurbs() {
  const { error } = await db().from("private_blurbs").select("id").limit(1);
  if (error) fail(error);
}

export async function savePrivateBlurb(column: BlurbColumn, id: string, userId: string, review: string) {
  const { error } = await db()
    .from("private_blurbs")
    .upsert({ user_id: userId, [column]: id, review, updated_at: new Date().toISOString() }, { onConflict: column });
  if (error) fail(error);
}

export async function removePrivateBlurb(column: BlurbColumn, id: string) {
  const { error } = await db().from("private_blurbs").delete().eq(column, id);
  if (error && !missing(error)) fail(error);
}
