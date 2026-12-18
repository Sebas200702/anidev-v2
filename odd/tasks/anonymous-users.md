Objective: let visitors use server-side features (lists, playlists, progress sync) without an account through Better Auth's `anonymous` plugin, and move their data into the real account when they sign up or sign in.
Branch: feat/anonymous-users (worktree /home/sebas2007/Projects/anidev-v2-anonymous, base origin/master ea7cb1d5). Delivery: one PR. Test runner: vitest (`bun run test`), `bun run check:types`, `bun run check`, Playwright e2e for the link flow.
Risk: item 1 (new `isAnonymous` column, data moved between users), item 2 (auth: new sign-in path, session gating), item 3 (`/api/user/me` response gains a field).

## Specs

- S1 Plugin: enable Better Auth 1.7 `anonymous()` in `src/lib/auth/server.ts`; add the `isAnonymous` boolean to the `user` Drizzle schema with a generated migration (local only; the maintainer applies production). Expose a custom `POST /api/auth/anonymous` route that calls `auth.api.signInAnonymous` and forwards Set-Cookie, with its own IP rate-limit bucket and a bot guard (reject known crawler user agents and requests without a browser `Sec-Fetch-Site`/`Origin` match). Calling it while already signed in returns the current user without creating another.
- S2 Lazy creation: the anonymous user is created only on the first server-bound write (add to list, playlist write, progress sync, queue save, search history), never on page load. One client helper `ensureSession()` runs before those writes and is single-flight.
- S3 Guest data upload: right after the anonymous user is created, the device's `:guest` local progress (episode and manga) is uploaded through a new bounded `POST /api/user/import-local` (zod-bounded arrays, original `updatedAt` preserved, no list side effects).
- S4 Link: `onLinkAccount({ anonymousUser, newUser })` moves every row the anonymous user owns (lists, list entries, watch and manga progress, playlists, playlist likes, queue, search history, profile data if any) to the new user inside one transaction, resolving unique-key conflicts in favour of the most recent `updatedAt`. Works for email sign-up, email sign-in and social sign-in.
- S5 Anonymous users are never deleted automatically (user, verbatim: "SIN QUE SE BORREN LOS ANONIMOS"). Assumption: after a successful link, the now-empty anonymous row is removed by the plugin default; no expiry job exists.
- S6 Preferences: anonymous users can change their preferences, but they stay on the device and are not synced across devices (user, verbatim: "QUE PUEDAN HACER SUS PREFERENCIAS PERO NO SE SINCRONIZAN ENTRE DISPOSITIVOS"). Settings account-sync stays off for anonymous users.
- S7 Gating: introduce one `isRealUser(user)` (`!!user && !user.isAnonymous`) and use it wherever "signed in" means "has an account": `/api/user/me` (adds `isAnonymous`), player dock `data-signed-in`, client shell validation, the `anidev_signed_in` hint cookie (not emitted for anonymous sessions), settings panels, profile menu, account-only setting rows, onboarding/profile lookups, `getLook` appearance lookup. Anonymous users are treated as visitors in the UI (no avatar, no profile menu) and see a notice: "Create an account so you don't lose your data".
- S8 Local scope: device-local storage stays under the `:guest` scope for anonymous users (no orphaned data); it switches to `:user:<id>` only for real accounts.
- S9 Logout of an anonymous session is not offered in the UI; signing in with a real account links instead.

## Tasks

| ID  | Specs                                    | Route                                       | Status  | Commit |
| --- | ---------------------------------------- | ------------------------------------------- | ------- | ------ |
| T1  | S1, S3 (server), S4, S5, S7 (server)     | delegated writer (server), parallel with T2 | pending | —      |
| T2  | S2, S3 (client), S6, S7 (client), S8, S9 | delegated writer (client), parallel with T1 | pending | —      |
| T3  | all                                      | e2e + independent verifier                  | pending | —      |

Contract between T1 and T2:

- `POST /api/auth/anonymous` → 200 `{ data: { user: { id, isAnonymous: true } } }` with Set-Cookie; 429 when rate-limited; 403 for bots.
- `GET /api/user/me` → user object gains `isAnonymous: boolean`.
- `POST /api/user/import-local` body `{ episodes: { animeId, episodeNumber, seconds, duration?, updatedAt }[], manga: { mangaId, source?, chapterId?, chapterNumber, page, pageCount?, updatedAt }[] }`, max 200 + 200 items → 200 `{ data: { imported: { episodes, manga } } }`; requires a session (anonymous or real).

## Log

- L1 (2026-12-18, user): "AHORA VAMOS CON LOS CAMBIOS GRANDES" / "Todos, en ese orden"; block 2 choice: "Plugin anónimo completo".
- L2 (2026-12-18, user, on the proposed defaults): "SIN QUE SE BORREN LOS ANONIMOS, Y QUE PUEDAN HACER SUS PREFERENCIAS PERO NO SE SINCRONIZAN ENTRE DISPOSITIVOS". Accepted defaults kept: lazy creation, guest upload, link via onLinkAccount, visitor UI with notice. Dropped: 30-day expiry job.
- L4 T1 done (server). Plugin + `drizzle/0045_known_butterfly.sql` (`ADD COLUMN "is_anonymous" boolean DEFAULT false`). `/api/auth/anonymous` (bot guard 403, `rl:anon:<ip>` 10/min 429, idempotent). `/api/user/import-local` (200+200, newer-wins in ON CONFLICT WHERE, no list side effects; manga entries without source/chapterId skipped). Link service in `src/lib/auth/link-anonymous/` (lib may not import @user): moves user_anime_list, watch_progress, manga_progress, user_queue (newest updated_at wins), playlist_like (account wins, like_count adjusted), playlist, search_history, music_play, profile (account wins), party_member (account wins per room), party_room.owner_id — plain UPDATEs keep updated_at. Account-only routes gated in middleware (`anonymous-gate`): password, sessions, verify-email, link, POST /api/user, lists/import, non-GET /api/user/:id. Hint cookie not emitted for anonymous. Known gaps: playlist cap may be exceeded after merge; profile/appearance caches not invalidated on link; login.astro/register.astro/header.astro still use `locals.user` (seam task). Only rendered-SQL tests: needs one run against a throwaway Postgres.
- L5 Decision: anonymous users may use party rooms (consistent with "Plugin anónimo completo": all server features except account-only ones).
- L6 T2 done (client), commit 786b1a12; T1 commit 2ef747da. `ensureSession()` single-flight with 5-min cooldown on 403/429; guest upload once per user (epoch-ms updatedAt, accepted by T1); `isRealUser` gates dock, header (no sign-out for guest), settings, account-sync (prefs never upload for guests), privacy panel; `currentUserId()` null for anonymous. Add-to-list and new playlist call ensureSession. Notice mounted only on the settings page.
- L7 Integration task T3a: `isRealUser` in login.astro, register.astro, header.astro and preferences page; mount the notice in the base layout; remove the shared→player import (inject the guest uploader); quick-search clear-history path; run link + import SQL against a throwaway Postgres; full suite.
- L3 Exploration (origin/master): no anonymous server data today; #290 scopes local progress as `${base}:guest` / `${base}:user:<id>` via `currentUserId()` from the cached shell; no Better Auth browser client (custom routes call `auth.api.*`); the plugin's after-hook fires on `/sign-in*`, `/sign-up*`, `/callback*`; social sign-in already forwards request headers; `anidev_signed_in` hint cookie is set on any session Set-Cookie; ~12 places equate `locals.user` with a real account.
