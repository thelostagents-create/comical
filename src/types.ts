export type LibraryStatus = "reading" | "completed" | "plan_to_read" | "dropped";

export type RatingTargetType = "series" | "issue";

export interface Profile {
  id: string;
  username: string;
  bio: string;
  avatar_url: string | null;
  banner_url: string | null;
  fandoms: string;
  nickname: string;
  is_admin: boolean;
  is_muted: boolean;
  is_banned: boolean;
  card: Partial<ProfileCard> | null;
  created_at: string;
  // Absent until 0019_public_journals.sql has been run.
  comic_journal_public?: boolean;
  tv_journal_public?: boolean;
  journal_cover_url?: string | null;
  tv_journal_cover_url?: string | null;
}

/**
 * A hypercustomizable profile card a user can turn on in place of the
 * standard profile header. Banner/avatar/bio/nickname/username still come
 * from the main profile row — this is only the cosmetic, freeform part.
 */
export interface ProfileCard {
  enabled: boolean;
  title: string;
  blurb: string;
  bgColor: string;
  cardColor: string;
  accentColor: string;
  textColor: string;
  borderColor: string;
  // The header's text. Unset means it follows the box color.
  titleColor?: string;
  box3Title: string;
  box3Body: string;
  // Not card styling, but kept here so it needs no column of its own.
  favoriteTv?: FavoriteTvPick[];
  savedThemes?: (ThemeColors | null)[];
  // What the owner calls their journals; blank means the usual name.
  journalNames?: { comics?: string; tv?: string };
}

export type ThemeColors = Pick<ProfileCard, "bgColor" | "cardColor" | "accentColor" | "textColor" | "borderColor" | "titleColor">;

export interface FavoriteTvPick {
  id: string;
  kind: "movie" | "tv";
  title: string;
  posterUrl: string | null;
}

export interface Series {
  id: string;
  title: string;
  publisher: string;
  description: string;
  cover_url: string | null;
  start_year: string | null;
  created_by: string | null;
  created_at: string;
}

export interface Issue {
  id: string;
  series_id: string;
  issue_number: string;
  title: string;
  cover_url: string | null;
  created_by: string | null;
  created_at: string;
}

export interface LibraryEntry {
  id: string;
  user_id: string;
  series_id: string;
  status: LibraryStatus;
  starred: boolean;
  added_at: string;
}

export interface Read {
  id: string;
  user_id: string;
  issue_id: string;
  read_at: string;
}

export interface Rating {
  id: string;
  user_id: string;
  target_type: RatingTargetType;
  target_id: string;
  rating: number;
  review: string;
  // Added on reading your own private blurb; not a column.
  review_private?: boolean;
  created_at: string;
  updated_at: string;
}

export interface Follow {
  follower_id: string;
  followee_id: string;
  created_at: string;
}

export interface Character {
  id: string;
  name: string;
  description: string;
  image_url: string | null;
  publisher: string;
  comicvine_id: string | null;
  series_id: string | null;
  created_by: string | null;
  created_at: string;
}

export const LIBRARY_STATUS_LABELS: Record<LibraryStatus, string> = {
  reading: "Reading",
  completed: "Completed",
  plan_to_read: "Plan to Read",
  dropped: "Dropped",
};

export type ReactionType = "thumbs_up" | "heart" | "laugh" | "wow" | "sad";

export const REACTION_TYPES: ReactionType[] = ["thumbs_up", "heart", "laugh", "wow", "sad"];

export const REACTION_EMOJI: Record<ReactionType, string> = {
  thumbs_up: "👍",
  heart: "❤️",
  laugh: "😂",
  wow: "😮",
  sad: "😢",
};

export interface FandomPost {
  id: string;
  user_id: string;
  body: string;
  image_url: string | null;
  created_at: string;
}

export interface FandomReaction {
  id: string;
  post_id: string;
  user_id: string;
  reaction: ReactionType;
  created_at: string;
}

export interface FandomReply {
  id: string;
  post_id: string;
  user_id: string;
  body: string;
  created_at: string;
}
