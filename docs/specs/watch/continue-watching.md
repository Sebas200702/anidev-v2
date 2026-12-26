# watch/continue-watching Specification

## Purpose

The "Continue where you left off" list of an account: the latest unfinished episode per anime and the manga in progress, so every device shows the same list.

## Requirements

### Requirement: Manga reading position is stored per account

`PUT /api/user/manga-progress` (session user only, also `POST` for `sendBeacon`) MUST upsert one `manga_progress` row per `(user_id, manga_id)` from `{ mangaId, source, chapterId, chapterNumber|null, page (0-based), pageCount }` and answer `204` with `Cache-Control: private, no-store`. The body is strict: a `userId` in it is a `400`. `chapterId` MUST be a stored id (`1234`) or a numbered one (`n12.5`), and `page` MUST be lower than `pageCount` unless `pageCount` is `0` (unknown); anything else is a `400`. Without a session the answer is `401`; an unknown manga is `404 MANGA_NOT_FOUND`. Rows cascade when the user or the manga is deleted.

### Requirement: The continue list merges anime and manga, newest first

`GET /api/user/continue` (session user only, `private, no-store`) MUST answer `{ data: ContinueItem[] }`, newest `updatedAt` first, at most 20.

- Anime: the latest `watch_progress` row per anime. A row that is `completed`, or whose progress is at least 95 % of a known duration, hands over to the next episode from its start; without a next episode, or while that episode has not aired, the title is left out until it airs. The device's own entries and the hero's "Continue ep. N" follow the same rule. `thumbnailUrl` is `/media/episode/{episodeId}/thumbnail`; `href` is `/anime/{animeId}/episode/{episodeNumber}` (the player resumes at the saved second).
- Manga: the `manga_progress` rows, dropped when `page >= pageCount - 1` (the last page was reached). An unknown `pageCount` (`0`) stays listed. `href` is `/manga/{mangaId}/chapter/{chapterId}`; `pageImageUrl` is `/api/manga/{mangaId}/page-thumb?source=&chapter=&page=`.

### Requirement: The page thumbnail is signed fresh on every load

`GET /api/manga/:malId/page-thumb?source=&chapter=&page=` (public, no user data) MUST answer `302` to the page signed at `size=light` (`/api/manga/image/:token?size=light`), or to the manga cover when the chapter has no stored source, the page is not in the list or resolving fails, with `Cache-Control: private, max-age=300`. The `Location` is always under `/api/manga/image/` or `/media/manga/`. Malformed params are a `400`. The upstream page list of a chapter is cached in Dragonfly for 10 minutes (`manga:pages:v1:<malId>:<chapterId>`, never the signed token), so cards do not call a provider per request. It has its own rate-limit bucket, `rl:manga-thumb:<ip>` (120/min).

### Requirement: A title can be removed from the list, keeping its progress

Every card MUST offer a remove button. Pressing it asks first (the shared confirmation: "Remove <title> from the list?"); on confirm the card leaves at once and a toast offers Undo. `DELETE /api/user/continue?kind=anime|manga&id=` (session user only, `private, no-store`) MUST upsert one `continue_dismissal` row per `(user_id, kind, media_id)`. A removed title stays off the list while its progress is not newer than the removal, so watching or reading it again brings it back. No progress is deleted. `GET` answers the removals in `meta.dismissed` (`{ kind, id, at }`) so a device can apply them to its own entries. The device also records its removals in `localStorage` (guests, sync off). Removals cascade with the user and move with an anonymous account's data.

### Requirement: A removal can be undone

Undo MUST bring back the state from before, on the device and in the account: the card returns to its place, and a title that already had an older removal keeps that older one. `DELETE` answers `previousAt` (the removal date it replaced, or `null`); `PUT /api/user/continue?kind=anime|manga&id=[&at=<previousAt>]` (session user only, `private, no-store`) writes that date back, or deletes the removal when `at` is absent, and answers `{ restored: true }`. Account requests of one title run in order, so an Undo during a pending `DELETE` ends restored. Guests and accounts with sync off change the device only.

A refused or failed request is rolled back and reported: "Could not remove <title>" (the card returns) or "Could not restore <title>" (the card stays removed), each with Retry.
