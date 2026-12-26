# Comical

Track what comics you're reading, rate issues and series, and follow other
readers to see their activity — a Goodreads-style tracker for comics.

## Features

- **Shared catalog** — series, issues, and characters are crowd-sourced and
  shared across all users, primarily populated by Comic Vine imports (see
  below). Discover and "Add a comic" only let you browse/search the
  existing catalog or pull a title in from Comic Vine — there's no
  standalone "create a new series" or "add a character" form (Favorite
  Characters is the one exception, since a favorite needs *some* character
  row to point at).
- **Personal library** — add series to your shelf with a status (Plan to
  Read / Reading / Completed / Dropped), mark individual issues read/unread,
  see per-series progress, and rate + leave a note right when you add a
  comic. Star a series (from its detail page) to pin it to the top of your
  library, marked with a small star badge on its tile; a completed series
  gets a checkmark badge in that same top-right spot, shifting left of the
  star instead of overlapping it if the series is also starred. Your
  library itself loads 50 series at a time (most recently added first),
  fetching another 50 as you scroll near the bottom, so it stays fast no
  matter how large your library gets. "Add a comic" opens showing just the
  6 most recently added catalog series — type to search the whole catalog,
  or search Comic Vine directly to pull in a title that isn't in the
  catalog yet.
- **Ratings & reviews** — 1-5 star ratings with an optional written review,
  on series or individual issues.
- **Discover** — browse the catalog across two categories: Comics and
  Characters. Comics opens to the 12 most-recently-added series; Characters
  opens to the 6 most-recently-added (fewer rows to fetch/render before
  you've typed anything); type to search the full catalog. Tap a character
  (here or in Journal's most-read characters) to see their **Comic
  Spotlights** — their top 3 series in the shared catalog by linked-issue
  count (`issue_characters`, from Comic Vine imports), catalog-wide rather
  than just what you've personally read. Use the small pencil button on a
  character's tile to set how that character's photo looks *to you* —
  it's stored on your device only (`localStorage`), never written to the
  shared catalog, so it never changes what anyone else sees.
- **Comic Vine search** — when adding a comic, search Comic Vine's real
  database instead of typing everything by hand, with an optional year
  filter for when a title has multiple runs (e.g. several different
  "Batman" volumes across decades); picking a result imports the title,
  publisher, start year, cover art, description, and its full issue list —
  plus, for every imported issue, the real characters Comic Vine says
  appear in it (`character_credits`), auto-creating/linking catalog
  characters and pulling in a photo for any newly-created one. Optional —
  requires the `comicvine` edge function (see below). The start year shows
  next to the publisher everywhere a series is listed (catalog search,
  Discover, a series page), so same-titled runs from different years are
  easy to tell apart. There's no manual "add issue" — issues only come in
  via a Comic Vine import.
- **My Journal** — a pinned first tile in your Library with a custom cover
  image. Opens to your reading stats (issues read, series, most-read
  characters) and a running feed of every "blurb" (written review) you've
  left on a series or issue. Most-read characters is based only on real
  Comic Vine character data (`character_credits`) for issues you've marked
  read — a character only shows up if Comic Vine actually lists them in
  something you've read, no guessing from series titles. Tap one to see
  every comic run you've read featuring them, 3 at a time with up/down
  buttons to page through the rest. An "everything you've read" section at
  the bottom lists every issue you've marked read, most-recent first,
  condensing a run of consecutive same-series reads into one "Issues X–Y"
  row dated to the most recent read in that run. Collapsed by default and
  only fetched when you tap "Show", loaded 50 at a time with a "Show 50
  more" button up to a hard cap of 500 — so a normal Journal visit costs
  nothing, and even paging all the way through never turns into a single
  unbounded fetch for a heavy reader.
- **Fandom** — a tweet-style feed: post short updates with `#hashtags`,
  react to any post with 👍 ❤️ 😂 😮 😢, reply to a post (replies are
  collapsible), and search hashtags to jump straight to everything posted
  under one.
- **Basic content filter** — posts, replies, and profile bio/fandoms text
  are checked against a profanity/slur wordlist (the `bad-words` package)
  before they're allowed to save; blocked text shows an inline error
  instead of silently posting. Client-side only, so treat it as a
  deterrent for genuine users rather than abuse-proof moderation.
- **Anti-spam rate limit** — capped at 5 Fandom posts and 5 replies per
  rolling 60 seconds, per person. Unlike the content filter, this is
  enforced in the database (a restrictive RLS policy), not just the
  client, so it can't be bypassed by calling the API directly.
- **Notifications** — a bell icon in the top bar with an unread badge.
  You're notified when someone reacts to or replies to your Fandom post, or
  follows you (never for your own actions on your own stuff). Tap the bell
  to see recent activity and jump to it; opening the list marks it read.
- **TV** — a separate tab for movies and shows (movies from OMDb, shows from
  TVmaze, which needs no key): search and
  add, set a status, rate out of 5, and tick off episodes season by season.
  Needs `0016_watch.sql` and the `omdb` edge function (deploy it, then add an
  `OMDB_API_KEY` secret with a free key from omdbapi.com).
- **TV Journal** — the same idea as My Journal, for TV: minutes watched and other
  stats, most-watched shows, your blurbs, and everything you've watched.
- **Journals on profiles** — visitors can read your comic and TV journals,
  unless you switch either one off under Edit profile.
- **Favorite TV** — pick up to 3 movies or shows from *your own TV list*.
  Saved with the profile (`profiles.card`), so it shows even when the TV
  journal is private.
- **Favorite comics** — pick up to 3 favorite series on your profile
  (shown below favorite TV), picked only from comics already in *your own
  library* (not the whole shared catalog) — search and tap, no ad-hoc
  creation. Tap a favorite to open that series.
- **Public reviews** — every comic series, movie and show shows its average
  out of 5 and a See reviews button, where others can like or dislike each
  review. Movie and show reviews come only from public TV journals. Likes
  need `0020_review_votes.sql`.
- **Private blurbs** — each blurb can be public or private. Private text is
  kept in its own owner-only table (`0021_private_blurbs.sql`); the star
  rating still counts towards the average.
- **Star filter** — narrow your library, your TV list or a title's reviews to
  one rating from 1 to 5.
- **Journal names** — rename your comic and TV journals under Edit profile.
  An opened journal still says which of the two it is.
- **Theme save slots** — in the custom profile editor, keep up to 3 sets of
  card colors and switch between them.
- **Customizable profile** — a banner image behind your avatar, an avatar
  photo (paste a URL or upload), a nickname shown above your @username
  (falls back to your username if left blank), and a free-text "fandoms"
  line, all editable from your own profile.
- **Social** — find and follow other readers from the Feed tab, browse
  their stats, and see what people you follow are reading and rating. A
  series page shows just the reader count, not who they are. The follower
  and following counts on a profile are clickable and open a list of those
  people, each tappable to open their profile.
- **Hypercustomizable profile card** — an optional alternate profile header
  you design yourself: a custom title bar and status line, your own color
  scheme (starts out matching the site's beige theme), and one
  renameable box ("Currently reading" by default), with a button to reset it all to the original look. "Edit profile" on your own profile has a Standard /
  Custom switch at the top; your banner, avatar, and nickname are
  shared between the two (bio and fandoms only show on Standard).
- **Admin moderation** — admins get a delete button on *any* Fandom post
  (not just their own), right on the Fandom board itself. A shield icon in
  the top bar (visible only to admins) opens a separate panel to mute
  (blocks posting/replying) or ban (blocks using the app) any user — shows
  9 users at a time, search to find anyone else. There's no in-app way to
  grant the first admin — see the migration notes below.
- **Light/dark mode** — toggle from the top bar; dark is near-black, light
  is a warm beige/cream. Defaults to light mode for new visitors.
- **Custom accent color** — pick your own accent color (presets or a hex
  code) from the palette icon in the top bar; it's stored per-device and
  stays the same across both light and dark mode (defaults to blue).
- **Accounts** — real email/password auth via Supabase, with a unique
  username per user and a "Forgot password?" email-reset flow.

## Run it

```bash
npm install
npm run dev
```

Then open the printed URL (default http://localhost:5173).

```bash
npm run build    # type-check + production build
npm run preview  # preview the production build
```

## Deployment

Live at **https://comical.pics**. `.github/workflows/deploy.yml` builds and
publishes `dist/` to GitHub Pages automatically on every push to `main` — no
manual deploy step. The custom domain is wired up two ways: `public/CNAME`
(copied into every build, tells GitHub Pages which domain to serve) and DNS
records at the domain's registrar pointing at GitHub Pages' servers — four
`A` records (`185.199.108.153`, `.109.153`, `.110.153`, `.111.153`) since
`comical.pics` is an apex domain, not a subdomain. The repo's Settings →
Pages also needs "Custom domain" set to `comical.pics` with "Enforce HTTPS"
enabled once DNS has propagated (can take up to a day, usually much less).

## Project structure

```
src/
  types.ts             # domain types
  theme.ts              # light/dark mode + accent color (localStorage)
  auth.tsx             # auth context (session + profile) and sign up/in/out
  lib/
    supabase.ts         # Supabase client
    data.ts              # all reads/writes: series, issues, characters,
                          # library, reads, ratings, follows, feed,
                          # journal blurbs, fandom posts/reactions/hashtags,
                          # notifications
    upload.ts             # uploads a File to Supabase Storage, returns its URL
    journalPrefs.ts       # journal cover image preference (localStorage)
    characterImagePrefs.ts # per-device character photo overrides (localStorage)
    contentFilter.ts       # profanity/slur check for user-submitted text
    format.ts              # shared display helpers (timeAgo)
  App.tsx               # tab shell (Library / TV / Fandom / Discover / Feed / Profile)
  components/
    AuthGate.tsx         # login/signup screen, gates the app on a session
    Library.tsx          # your shelf + add-series flow (search/Comic Vine + rate)
    Watch.tsx             # TV tab — movies, shows, episode tracking
    TvJournal.tsx         # TV stats, blurbs, and watch history
    Journal.tsx           # pinned "My Journal" — stats, top characters, blurbs
    SeriesDetail.tsx      # series info, status, rating, issue list + add issue
    Discover.tsx          # browse Comics / Characters
    Fandom.tsx             # tweet-style posts, reactions, hashtag search
    Feed.tsx                # activity from people you follow + find friends
    Profile.tsx              # your or someone else's profile and favorites
    EditProfileModal.tsx      # standard/custom profile editor
    ProfileCard.tsx            # renders the custom profile card
    AccentPicker.tsx          # accent color picker modal
    ImageField.tsx             # image input: paste a URL or import a photo
    RatingStars.tsx, Modal.tsx, Icons.tsx, Toast.tsx   # shared UI
supabase/
  migrations/            # schema (run in order in the SQL editor)
  seed.sql                # optional starter catalog
  functions/comicvine/     # edge function proxying Comic Vine (optional)
```

## Backend (Supabase)

This app requires a Supabase project — there's no local/offline mode.

**Setup**

1. Create a free project at [supabase.com](https://supabase.com).
2. In the **SQL editor**, run the migrations in order:
   `supabase/migrations/0001_init.sql` (schema: `profiles`, `series`,
   `issues`, `library_entries`, `reads`, `ratings`, `follows`, row-level
   security, and a trigger that auto-creates a profile row on sign-up), then
   `supabase/migrations/0002_characters_shows.sql` (`characters`, `shows`),
   then `supabase/migrations/0003_fandom_favorites_storage.sql` (Fandom
   posts/reactions/hashtags, favorite characters, and a public `images`
   Storage bucket + policies so photos can be uploaded from the app), then
   `supabase/migrations/0004_character_publisher.sql` (adds a `publisher`
   column to `characters`), then
   `supabase/migrations/0005_issue_characters.sql` (adds `comicvine_id` to
   `characters` and an `issue_characters` link table for real per-issue
   character data from Comic Vine imports), then
   `supabase/migrations/0006_fandom_replies.sql` (adds `fandom_replies`), then
   `supabase/migrations/0007_library_starred.sql` (adds a `starred` column to
   `library_entries`, letting you pin a series to the top of your library),
   then `supabase/migrations/0008_notifications.sql` (adds `notifications`,
   for the reaction/reply/follow bell), then
   `supabase/migrations/0009_profile_customization.sql` (adds `banner_url`
   and `fandoms` to `profiles`), then
   `supabase/migrations/0010_favorite_series.sql` (adds `favorite_series`,
   for the favorite-comics list on a profile), then
   `supabase/migrations/0011_admin_moderation.sql` (adds `is_admin`,
   `is_muted`, `is_banned` to `profiles`, lets admins delete any Fandom
   post/reply, and blocks muted/banned users from posting), then
   `supabase/migrations/0012_nickname.sql` (adds `nickname` to `profiles`),
   then `supabase/migrations/0013_fandom_rate_limit.sql` (adds a
   restrictive insert policy capping Fandom posts/replies at 5 per
   rolling 60 seconds, per person), then
   `supabase/migrations/0014_series_start_year.sql` (adds `start_year` to
   `series`), then `supabase/migrations/0015_profile_card.sql` (adds a
   `card` jsonb column to `profiles`, for the hypercustomizable profile
   card), then `supabase/migrations/0016_watch.sql` (`watch_titles` and
   `watched_episodes`, for the TV tab), then
   `supabase/migrations/0017_tv_journal.sql` (stars, blurbs and finish dates,
   for the TV tab and TV Journal), then
   `supabase/migrations/0018_times_watched.sql` (times watched), then
   `supabase/migrations/0019_public_journals.sql` (journals on profiles).
3. **To use the admin panel**, make yourself an admin once via the SQL
   editor (there's no in-app way to grant the first admin):
   ```sql
   update public.profiles set is_admin = true where username = 'yourname';
   ```
4. Auth → Providers: **Email** should be enabled by default.
5. For the "Forgot password?" flow to work: Authentication → URL
   Configuration → **Redirect URLs**, add the URL the app is served from
   (`https://comical.pics/` in production, or `http://localhost:5173/` for
   local dev). Without this, the reset-password email link won't be
   allowed to send the user back into the app.
6. **Optional but recommended:** in the SQL editor, run `supabase/seed.sql`
   to pre-populate the catalog with 12 well-known series (Saga, Batman, The
   Sandman, Watchmen, Ms. Marvel, Chainsaw Man, Invincible, and more), each
   with a run of issues already logged. Skip this if you'd rather start
   from an empty catalog and add everything yourself.
7. Copy `.env.example` to `.env.local` and fill in your **Project URL** and
   **anon key** (Project Settings → API).
8. `npm run dev`.

### Comic Vine search (optional)

Lets "Add a comic" search a real, huge cross-publisher comics database
instead of only your own crowd-sourced catalog, and pulls in real
character-per-issue data (Comic Vine's `character_credits`) that powers
most-read characters and their runs. Skip this and the rest of
the app works exactly the same — you'll just add series by hand or from
`seed.sql`, and since those have no character data, most-read characters
will simply stay empty for them.

1. Get a free API key at
   [comicvine.gamespot.com/api](https://comicvine.gamespot.com/api/) (needs
   a GameSpot/Comic Vine account).
2. Install the [Supabase CLI](https://supabase.com/docs/guides/cli) if you
   don't have it, then from the repo root:
   ```bash
   supabase login
   supabase link --project-ref <your-project-ref>   # find this in your project's URL/settings
   supabase secrets set COMICVINE_API_KEY=<your-key>
   supabase functions deploy comicvine
   ```
3. That's it — no client-side env vars needed, the function URL is derived
   from your existing Supabase project URL. Comic Vine's free tier is rate
   limited to 200 requests/hour. Character data (and character photos) only
   come from an issue's/character's own detail endpoint (Comic Vine doesn't
   include either on bulk/list endpoints), so a series import costs roughly
   1 (volume) + 1 per issue for the first 25 (every issue is imported, but
   only those get character data) + 1 per *new* character encountered (capped at 15
   per import) — at most about 40 requests, a fifth of the hourly budget,
   paced in small batches with a delay between them rather than fired all at
   once. Characters already in your catalog don't re-cost a request, and
   issues past the first 25 still import fine, just without character
   data. A comic that was imported with only some of its issues has a "Get
   missing issues" button above its issue list, and "Get more
   characters" next to it looks up the next 25 issues that have none.

### Data model

- `series` / `issues` / `characters` are a **shared, crowd-sourced catalog**,
  readable by everyone. (A `shows` table also exists from an earlier version
  of the app; it's no longer used by the UI, kept only so existing data
  isn't dropped.)
- `library_entries`, `reads`, and `ratings` are **per-user** rows (each row
  is owned by one `user_id`) but are publicly readable, so profiles and the
  feed can show what other people are doing. Row-level security restricts
  writes to the owning user. `library_entries.starred` pins a series to the
  top of that user's library (starred first, then most-recently-added).
- `follows` is a simple `follower_id -> followee_id` edge table that drives
  the Feed.
- `fandom_posts` are public tweet-style posts; `fandom_post_hashtags` are
  the `#tags` parsed out of a post's body (used for hashtag search);
  `fandom_reactions` is one row per user/post/reaction-type (👍 ❤️ 😂 😮 😢).
- `issue_characters` links an issue to the characters Comic Vine says
  appear in it (`character_credits`), populated automatically on import —
  this is the *only* source most-read-characters uses; a character with no linked read issues simply doesn't show up.
  `characters.comicvine_id` dedupes the same character across separate
  imports instead of creating a new row every time.
- `favorite_series` links a user to a series on their profile, capped at 3
  per user (in the client).
- `profiles.is_admin` / `is_muted` / `is_banned` drive moderation:
  `is_admin` gates the admin panel and an extra RLS policy letting admins
  delete any Fandom post/reply; `is_muted`/`is_banned` are enforced by a
  restrictive RLS policy that blocks new posts/replies regardless of the
  owner-only policy, and `is_banned` additionally blocks the whole app
  from rendering (`AuthGate`). All three can only be flipped through the
  `set_user_moderation` RPC, which re-checks the caller is an admin
  server-side. `profiles.nickname` is just a display label — the
  `@username` handle itself never changes.
- `profiles.card` is a single jsonb blob holding the hypercustomizable
  profile card (title, status line, 5 colors, 1 renameable box). Keeping it as one column rather than many lets its
  shape grow later without another migration; the client merges whatever's
  stored over a set of defaults, so an older saved card never breaks on a
  newly-added (or since-removed) field.

## Notes

- Every image field (series/character/show/journal covers) accepts either a pasted URL or an uploaded
  file — uploads go to a public `images` bucket in Supabase Storage (see
  migration `0003`).
- The accent color is a client-side preference (`localStorage`), not synced
  across devices.
- Every grid/list cover and avatar image below the fold uses native
  `loading="lazy"`, so scrolling a long Library, Discover, or Fandom feed
  only downloads the images actually scrolled into view.
