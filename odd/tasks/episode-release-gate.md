# Episode release gate

Episodes that have not aired cannot be played; they read "Coming soon" with their date.
Branch: `feat/redesign-t18-mockup-fidelity` (local). Delivery: ask-on-risk. Tests: `bunx vitest run <path>`.

## Specs

- S1. User: "Puedes corregir el tema de los capitulos que no se han emitido , que no se puedan reproducir hasta que salgan". An unreleased episode has no way to play: episode list, "Watch Now", carousel, continue watching, next episode, up-next queue, direct URL and the playback API. Released episodes keep working exactly as before.
- S2. User: "y que salga pues un proximamente con fechas". An unreleased episode shows "Coming soon" with its date, in English UI copy. The date is in the viewer's zone when the hour is known. An estimated date reads "Expected 3 Jan", never as confirmed. Without a date it reads only "Coming soon". A premiere whose day is not confirmed shows only month and year (`@utils/premiere-date`), never day 1.
- S3. Release rule, one pure function (assumption, checked against the 2026-12-26 production backup). `number` = K, L = highest episode number with an own date that is already past, D = its date:
  1. Own date (`episode.aired`): that day at the anime's broadcast hour (JST), or 00:00 JST when the hour is unknown. Exception: anime `Finished Airing` and the date is more than 60 days after `aired_to`: wrong data, released (mal 3990, 48832, 61813).
  2. No own date, anime `Not yet aired` and `aired_from` is null or future: unreleased; date = premiere.
  3. No own date, `Currently Airing` and `broadcast_day` known: K > L gives D + 7 x (K - L) days; no L at all gives `aired_from` + 7 x (K - 1) days; both estimated. K < L: released.
  4. An undated, unreleased episode above the announced total has no estimated date, unless a dated episode is above it too (stale total).
  5. Anything else: released. Unknown never blocks.
- S4. The payload carries the release as data (`release: { airsAt: string | null, isEstimated: boolean, isDayKnown: boolean } | null`; null = no restriction), never a "released now" flag: lists are cached and HTML is edge cached, so "now" is compared when rendering and again in the browser. An episode unlocks by itself when its time comes, without a deploy or a purge.
- S5. The playback API refuses an unreleased episode with `403 EPISODE_NOT_AIRED` and starts no source search. It is the real lock; the UI follows it.

## Tasks

- [x] T1 (S3, S4, S5) release function, payload, cache version, playback API. Route: delegated. Commit d7e00adc.
- [x] T2 (S1, S2) episode list, episode page, hero and carousel buttons, next and queue, continue watching. Route: delegated, after T1. Commit c6497c26.

## Log

- L1 (2026-12-26), user, verbatim: "Puedes corregir el tema de los capitulos que no se han emitido , que no se puedan reproducir hasta que salgan"
- L2 (2026-12-26), user, verbatim: "y que salga pues un proximamente con fechas"
- L3 Evidence: 241,741 of 453,679 episodes have no `aired`. The rule blocks 149 + 898 + 339 episodes of airing anime (34, 22 and 10 titles), 5,194 of not yet aired anime and 6 of 9 future-dated rows of finished anime.
- L4 (2026-12-26), user, verbatim: "valida los capitulos de las series"
- L5 Audit of the production backup: undated rows above a total that no dated episode exceeds: 192 finished anime (5,045 episodes, no stored source, still open), 27 airing (4,693), 103 not yet aired (2,300). 5 not yet aired anime hold 87 past-dated episodes. 1,236 dates fall over a week before the premiere (351 finished anime) and 1,295 over a month after the end (275).
- L6 Checks for T2: 4151 passed and 233 skipped (anime, user, search, party, cache, middleware), 2710 passed (player), types clean. Not run: integration, e2e, signed-in session, AniParty with two users.
