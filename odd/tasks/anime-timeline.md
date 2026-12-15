# Anime Timeline

Replace the detail page's "Watch order" (hero button + aside list) with a "Timeline": a compact summary on the Overview tab and a full vertical-line view in its own tab.
Branch `feat/anime-timeline` (worktree `../anidev-v2-timeline`). Delivery: ask-on-risk. Runner: Vitest (`bun run test`).

## Specs

- **S1 — Data.** "el orden del universo la linea de tiempo con el camino principal las side historis y demas". Main path = the existing sequel chain (`animeWatchOrderRepository.getSequelChain`, airing order). Branches = titles one relation hop from any chain node with `relation_type` in `Side Story`, `Spin-off` (kind `side-story`) or `Alternative Version`, `Alternative Setting` (kind `alternative`), excluding titles already in the chain, deduped (first anchor wins, side-story beats alternative), parental floor `safeAnimeFloor` applied, ordered by airing date, capped at 24. Each branch carries `anchorMalId` (the chain node it hangs off). Empty timeline when the chain has fewer than 2 titles AND there are no branches.
- **S2 — Type contract (shared by T1/T2, do not change shape):**

  ```ts
  // src/domains/anime/types/anime-timeline.d-types.ts
  export type AnimeTimelineBranchKind = 'side-story' | 'alternative'
  export interface AnimeTimelineBranch
    extends Omit<AnimeWatchOrderEntry, 'position' | 'isCurrent'> {
    kind: AnimeTimelineBranchKind
    anchorMalId: number
  }
  export interface AnimeTimeline {
    main: AnimeWatchOrderEntry[] // position 1..n, isCurrent set
    branches: AnimeTimelineBranch[]
  }
  ```

  Service: `animeTimelineService.getTimeline(malId): Promise<AnimeTimeline>` in `src/domains/anime/services/anime-timeline/`.
- **S3 — Overview summary.** "lo vamos a coloca en el contenido principal del overview pero resumido y ya no se va a llamar watch order se va a llamar time line". "usemos un componente mas breve para que no se paresca al del final". Section heading "Timeline" (JP ghost 年表, same `SectionHeading` style as siblings). Contents: a segmented progress bar (one equal segment per main title, current highlighted) with "Main story · X of N" and the airing span; a window of 3 compact rows (Now viewing / Up next / After that — or the 3 around the current title when it is last) reusing the existing watch-order row look (position, 40×60 thumb, title, meta); an "Also in this universe · N" row list of up to 3 branches with kind label; a "Full timeline · N →" link to the timeline tab. Placed on the Overview tab right after the synopsis. Hidden when the timeline is empty.
- **S4 — Full view.** "la vista de linea en el detalle" must keep the vertical line. New tab `timeline` (label "Timeline") in `ANIME_DETAIL_TABS`, shown only when the timeline is non-empty. Layout: vertical rail with one dot per main title; each main entry (poster, title, meta, score if available, "Now viewing" on current) on the rail; branches attached to the right of their anchor entry with kind label (side story solid gold accent, alternative dashed neutral).
- **S5 — Order.** "que no sea el orden cronologico de la histori sino el orden de emision que puedas cambiar". Release (airing) order is the default and only order without curated data; the story-order toggle is not rendered until curated story data exists.
- **S6 — Removals.** "y el botto del hero lo vamos a quitar". Remove the hero shortcut (`AnimeWatchOrderLink`) and the aside `AnimeWatchOrder` from the detail page. Episode page usage (`episode-watch-aside.astro`) stays unchanged.

- **S7 — Automatic story order (pending).** User: "no como crearias el orden de manera automatica ?" / "Hazlo entonces o deja lo anota do". Design agreed in chat: story order = topological sort of the franchise's Sequel/Prequel graph (precuela → secuela), airing date as tiebreak; release order = airing sort (current). Only reciprocal edges count (A Prequel B AND B Sequel A) to drop junk like "Angel Beats! → Prequel → Free! FrFr". Cycles/contradictions → that component falls back to airing order and no toggle. Branches stay anchored; a branch with Sequel/Prequel edges joins the line. Toggle "Release / Story" via URL `?order=story` (SSR, zero-JS links), shown only when both orders differ; summary window follows the chosen order. Evidence: 309 Prequel edges where the prequel aired later (JJK 0 48561 → 40748, NGNL Zero 33674 → 19815, Re:Zero Hyouketsu 38414 → 31240, AoT Kuinaki Sentaku 25781 → 16498). Not automatic (out of scope): era/place labels, universe resets (only via `Alternative Setting`). Before enabling: run over top franchises by members and review diffs. Pure service + tests + toggle, ~200–300 lines, no migration.
- **S8 — Overview section order (pending).** User: "para ajustar el orden de todas no solo la de el time line". Research (MAL, LiveChart, TMDB verified; NN/g scrolling/inverted pyramid/progressive disclosure) proposes: Synopsis → Timeline (franchise only) → Trailer (height capped ~480px) → Characters → Related → Staff → Media → Music; Related drops titles already shown in Timeline (≤2 left → compact row). Later iteration: airing → next-episode block under synopsis and trailer lower; not-yet-aired → trailer 1st/2nd. Approved by the user (L12).

## Tasks

| ID  | Specs          | Route                                                       | Status                                                                      | Commit |
| --- | -------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------- | ------ |
| T1  | S1, S2         | delegated (parallel writer A)                               | done (tests RED→GREEN, check:types 0)                                       |        |
| T2  | S3, S4, S5, S6 | delegated (parallel writer B) + 3 visual correction batches | done (check:types 0, tests green, visual check JoJo/SAO/Tantei/Kami no Tou) |        |
| T3  | —              | dev server + top-10 check                                   | done (10/10 HTTP 200, timeline tab + partial 200, empty timeline redirects) |        |
| T4  | S7             | delegated (parallel writer A, sonnet)                       | done (RED→GREEN, full gate green)                                           | 09e97017 |
| T5  | S8             | delegated (parallel writer B, sonnet)                       | done (RED→GREEN, full gate green)                                           | 87f9e30d |
| T6  | S1, S7         | delegated (writer, after gate writer)                       | done (cache + Promise.all, EXPLAIN < 0.5 ms/query, no new index)            | 18efa5fe |

## Log

- L1 (2026-12-14) user: "vamos a cambiar un poquito el enfoque de esto la idea es hacer un nuevo apartado en los detalles de la pagina en lugar de mostralo en el aside que se ve muy recargado lo vamos a coloca en el contenido principal del overview pero resumido y ya no se va a llamar watch order se va a llamar time line y este apartado la idea es que muestre cual es el orden del universo la linea de tiempo con el camino principal las side historis y demas creame un ejemplo de mockup con jojos"
- L2 user: "la pregunta seria es ahora como vas a resolver todo eso para todos los animes y tambien que no sea el orden cronologico de la histori sino el orden de emision que puedas cambiar , y que el resumen sea mas breve para que el time line tenga mas peso"
- L3 user: "y el botto del hero lo vamos a quitar"
- L4 user: "tendria que ser un resumen y si es una card porque usar una diferente usemos un componente mas breve para que no se paresca al del final vamos esfuerzate busca referencias"
- L5 user: "Porque eliminaste la vista de linea en el detalle pierde el sentido el cambio era solo para overview"
- L6 user: "Listo contruye y abre un dev server para probarlo con multiples animes"
- L7 decision: mockup https://claude.ai/artifact/Eyv2bg1ZRCNzdBz8vbiQWT is the visual reference (Main.dc.html = S3, Full.dc.html = S4). Era/universe grouping and story order need curated data: out of scope (S5).
- L8 note: local DB has 63825 `aired_from = 2026-01-01` (placeholder) so it sorts before 61469 (2026-03-19); data issue, not this feature.
- L9 user: "Y el orden de la historia ?" / "entonces para que lo colocastes en el mockup" — the mockup showed a story-order toggle and era/universe columns without data behind them; acknowledged as a mockup error.
- L10 user: "Hazlo entonces o deja lo anota do sube los cambio a una rama para seguir tabajando mas tarde" → S7/S8 recorded as pending, work pushed on `feat/anime-timeline`.
- L11 env: local DB needed all pending migrations (`bun run db:migrate`, user-approved, 0029 drops episode_source/episode_subtitle). Dev server: `bun run dev --port 4340` in this worktree; anonymous HTML is browser-cached 5 min (hard reload to see changes).
- L12 (2026-12-14) user: "si hazlo" — approves the S8 order as proposed and resumes T4. Branch merged with origin/master (v0.45.0) in worktree `../anidev-v2-timeline`. Route: T4 and T5 run as parallel writers with disjoint surfaces (T5 owns `panel.astro` and the related/trailer components; T4 exposes the active order inside the `AnimeTimeline` value so S7 needs no `panel.astro` change).
- L13 (2026-12-14) perf review from the DB/perf session (PR #248), on the user's request: (1) `getBranches` must use `NOT a.is_adult` instead of `safeAnimeFloor(sql\`a.mal_id\`, …)` (raw column takes the per-row fallback); (2) cache the order-independent data (chain + branch rows + story edges) per malId with `withStaleCache` + `CacheTtl.Long`, key `anime:timeline:v1:{malId}`, apply release/story order in memory; (3) run `getBranches` and `getStoryEdges` with `Promise.all`; (4) load the timeline once per render (page and partial); (5) no cookies/user markup on detail pages, check the partial route vs the edge cache; (6) timeline thumbs via shared `Picture` + `mediaWidthsUpTo(rendered×2)`, explicit size, lazy/async; (7) toggle stays SSR links, nav script changes minimal; (8) verify indexes with EXPLAIN on `anidev_prod_snapshot` (container `anidev-v2-postgres-1`, never remote prod), prod settings, median of 3 warm runs; budget < 10 ms db cold, ~0 cached. → T6.
- L14 evidence: T6 EXPLAIN on `anidev_prod_snapshot` (median of 3 warm runs): chain 0.16–0.44 ms, branches 0.18–0.40 ms, edges 0.03–0.08 ms for Gintama/Bakemonogatari/Fate/JoJo/Naruto/One Piece/Lupin; index scans only. The loader no longer calls `getWatchOrder` (unused on the detail page; it duplicated `getSequelChain`). Thumbs keep `MEDIA_THUMB_WIDTHS` because `mediaWidthsUpTo` returns `[]` below 160 px. `/partials/anime/**` is outside `html-cache`. Gate: check:types, test (6659), build green; `bun run check` fails only on lint errors in files this branch does not touch (`e2e/api/auth-session.spec.ts`, `src/domains/manga/__tests__/**`). Next: visual check on the dev server, then push/PR (user's decision).
