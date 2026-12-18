# Continue where you left off (anime + manga)

Branch `feat/continue-watching` (from master 71e3d52e). Delivery: ask-on-risk, one PR. Tests: Vitest (`bun run test`), integration for SQL, Playwright for wiring.

## Specs

- S1 (L1) "crear el componenete continua por donde lo dejaste para mangas y animes". One "Continue where you left off" home section listing anime and manga the user started, most recent first, one card per title (its latest episode / chapter).
  - A (assumption): it lives on the home page as a section `continue`, second by default (after the first home section, so the client-injected section appears below the fold with no visible jump; L4), and joins the Discover home section order/visibility settings (`site.home.sections`). Hidden when there is nothing to continue. Max 20 cards.
  - A: a finished episode/chapter is skipped (completed or ≥ 95 %); the card is dropped when the whole title is finished.
- S2 (L1) "que aparesca el tubnailo la pagina donde quedaste con una barra de progreso".
  - Anime card: the episode thumbnail (`/media/episode/{id}/thumbnail`, falling back to the anime poster), title, "Ep N", time left, and a progress bar of seconds / duration. Clicking resumes that episode at the saved second.
  - Manga card: the image of the page where reading stopped (resolved fresh, signed URLs expire after 6 h; light size), title, "Ch N · p X / Y", and a progress bar of page / page count. Clicking reopens that chapter at that page. Falls back to the manga cover when the page cannot be resolved.
- S3 (L1) "que funcione tanto en local como entre dispositivos si tiene la sincronizacion activada y la secion abierta".
  - Guests: built from localStorage (anime `anidev:player:progress`, manga progress) on this device.
  - Signed in with sync on: built from the account (anime `watch_progress`, new manga progress on the account) merged with local entries (newest `updatedAt` wins per title), so the same list shows on every device.
  - Signed in with sync off: local only, and progress is not sent to the account.
  - Works on edge-cached HTML (PR #281): the section is rendered empty/hidden and hydrated on the client.
- S4 (L1) "por defecto la sincronizacion al iniciar secion se active". Sync is on by default after signing in (an explicit "off" chosen by the user is kept). The existing account sync switch (`anidev:settings-sync`, Data page) governs settings and progress alike.

- S5 (L3) "que se pueda configurar si se muestra solo anime o solo manga o ambos juntos o por separado o ninguno". A setting on the Discover home page, `site.home.continue`: Together (default: one mixed section) | Separately (two sections, "Continue watching" anime then "Continue reading" manga, each placed where `continue` sits in the home order) | Only anime | Only manga | Off (no section, nothing fetched).

## Contract (shared by T1 and T2)

- `PUT /api/user/manga-progress` (session user only): `{ mangaId:number, source:string, chapterId:string, chapterNumber:number|null, page:number (0-based), pageCount:number }` → 204. Upsert per (user, mangaId); stores `updatedAt`.
- `GET /api/user/continue` (session user only, `no-store`): `{ data: ContinueItem[] }`, newest first, ≤ 20, finished entries excluded.
  - `ContinueItem` = `{ kind:'anime', animeId, title, posterUrl, episodeId, episodeNumber, episodeTitle|null, thumbnailUrl, progressSeconds, durationSeconds|null, href, updatedAt }` | `{ kind:'manga', mangaId, title, coverUrl, source, chapterId, chapterNumber|null, page, pageCount, pageImageUrl, href, updatedAt }`.
  - `updatedAt` is ISO; `pageImageUrl` is the page-thumb route below.
- `GET /api/manga/:malId/page-thumb?source=&chapter=&page=` (public, no user data): 302 to a freshly signed light page image, or to the cover on failure; `Cache-Control: private, max-age=300`.

## Tasks

- T1 (S1-S3), delegated writer A (DB + API, parallel with T2): done, 8d5b2c1b, a87d1f02, 09c2cadc, 2fdd9c30.
- T2 (S1-S5), delegated writer B (client stores, sync, section UI, home wiring): done, 6750e36f.
- T3 (S1-S5), parent: security verifier on T1 PASS (no blockers, notes fixed in a87d1f02); gate (check:types, test:coverage 8993 passed, build, client budget 682073 <= 690000) pass; browser check on :4323 (anime episode still + manga page card, progress, resume links) pass.

Risk: T1 item 1 (new table + migration 0044) and item 2 (per-user routes).

## Log

- L1 (2026-12-17): "ahora me puedes ayudar a crear el componenete continua por donde lo dejaste para mangas y animes que aparesca el tubnailo la pagina donde quedaste con una barra de progreso y que funcione tanto en local como entre dispositivos si tiene la sincronizacion activada y la secion abierta, por defecto la sincronizacion al iniciar secion se active"
- L2: exploration. Anime progress exists on the account (`watch_progress`, `/api/user/watch-progress`, GET per anime only) and locally (`anidev:player:progress`, `malId:ep` → seconds/duration/updatedAt). Manga progress is local only (`anidev:manga:progress:<source>:<manga>:<chapter>` → page index, no timestamp). No `continue` home key, no recent-progress API, no progress bar component. Settings sync flag `anidev:settings-sync` is on unless "off".
- L3 (2026-12-17): "que se pueda configurar si se muestra solo anime o solo manga o ambos juntos o por separado o ninguno" → S5, added to T2.
- L4 (2026-12-18): "no quiero que sea la primara seccion sino la segunda ya que se inyecta en el cliente para que no se vea el salto" → S1 default position: second.
