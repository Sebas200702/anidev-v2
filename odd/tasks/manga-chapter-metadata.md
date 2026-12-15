# Manga chapter metadata (batch catalog)

Objective: chapter metadata (number, volume, title, native title, publication date) and extra manga-level publication metadata stop being resolved on demand from reading providers and come from a batch ingest of metadata APIs. Reading sources (`manga_chapter*`, page refs) stay on demand. Repos: anidev (DDL, read path, migration map) + scraper `anime-scraper-v2` branch `feat/manga-chapter-metadata` (ingest). Runner: vitest (anidev), bun test (scraper).
Risk: additive migration (new tables/columns only); new scraper source with its own rate limits; no change to the reader.

## Specs

- S1: "los metadatos de los capitulos dejan de ser on demand, y se amplia el catalogo, que ahora hay fecha de publicacion, titulos del capitulos, no solo capitulo100 y otros metadatos de los capitulos, vamos a scrapearlos ahora"
- S2: "me das un backfill con la migracion y la ingesta, tambien lo dejas registrado en el mapa de migraciones del repo"
- S3: "quiero es los metadadtos no los links de el episodio" — the catalog stores no reading links, refs or page data.
- S4: "me gusta manga dex api, pero investiga si hay mas fuentes o bases de datos de metadatos de manga" → approved design: new table `manga_chapter_info` (one row per manga + number: volume, title, native title, publication date, sources), no links. MangaDex API = title/volume; MangaUpdates = official date (wins when the group is an official publisher); MangaBaka = MAL → MangaUpdates crosswalk. Ids stored in `manga_external_ids`.
- S5: "no solo los capitulos ganan metadata, los mangas tambien gana metadatos" — manga-level publication metadata (latest chapter and its date, final volume, total chapters, licensed, scanlation completed, anime adaptation range, publishers, magazines) in its own table.
- S6: "y los caps no tienen miniartura o portada?" → approved: chapter thumbnail = cover of its volume (MangaDex `/cover`, one more request in the same task), table `manga_volume_info` (manga, volume, cover) inside migration 0036; chapters without a volume fall back to the manga cover.

## Tasks

- T1 (S1, S2, S4, S5, S6): anidev migration `0036` — `manga_chapter_info`, `manga_publication_info`, `manga_volume_info`, `manga_external_ids.{mangadex_id, mangaupdates_id, mangabaka_id}`; registered in the repo migration map (`drizzle/` SQL + `drizzle/meta/_journal.json` and `0036_snapshot.json`) via `drizzle-kit generate`.
- T2 (S1, S3, S4, S5): scraper — mirror schema; source `mangaMetadata` (task `manga_metadata_hydration`, one per manga): MangaBaka crosswalk, MangaUpdates series + releases, MangaDex aggregate/feed (metadata only); pure merge; repository upserts.
- T3 (S1, S2): scraper — task seeding (popularity order), refresh policy (publishing hot 3 d, others 180 d), `slow` incremental group, backfill runbook.
- T4 (S1, S5, S6): anidev — chapter list enriched with catalog title/volume/date and volume-cover thumbnail; manga detail shows publication metadata.
- T5 (S2): `scripts/db/manga-metadata-backfill.sh` — end-to-end procedure (optional local restore of a production dump, migrate, seed, drain in rounds, coverage report); local DB refreshed from the 2026-12-14 production dump and fully backfilled.

## Log

- L1 (2026-12-15): "vamos a hacereste cambio, los metadatod de los capitulos dejan de ser on demand, y se amplia el catalogo, que ahora hay fecha de publicacion, titulos del capitulos, no solo capitulo100 y otros metadatos de los capitulos, vamos a scrapearlos ahora, y me das un backfill con la migracion y la ingesta, tambien lo dejas registrado en el mapa de migraciones del repo"
- L2 (2026-12-15): asked "MangaDex solo o los 9 proveedores en lote" → "eso no lo tiene fuentes mas confiables como myanime list o alguna api? quiero es los metadadtos no los links de el episodio"
- L3 (2026-12-15) research: MAL/AniList expose only `num_chapters`; Kitsu `/manga/{id}/chapters` exists but is empty (One Piece: no titles, no dates, every `volumeNumber: 1`). Viable: MangaDex API (number, volume, title, publishAt), MangaUpdates API (per-chapter release date + group; Chainsaw Man 327 releases, ch. 232 → 2026-03-24 by Viz/MANGA Plus), MangaBaka (no chapters; MAL → MangaUpdates/AniList/Kitsu crosswalk, `/v1/source/my-anime-list/{id}`), Wikipedia lists (official titles, volume dates, popular series only), Media Arts DB SPARQL (open query timed out).
- L4 (2026-12-15): "me gusta manga dex api, pero investiga si hay mas fuentes o bases de datos de metadatos de manga"
- L5 (2026-12-15): design approved: "si, pero prque descartaste viz, y no solo los capitulos ganan metadata, los mangas tambien gana metadatos". Viz has no public API; its official dates arrive through MangaUpdates (release group "Viz"). A viz.com / MANGA Plus title scraper and Wikipedia titles are follow-ups.
- L6 (2026-12-15): "si existe drizzle y drizzle meta" — the migration map is `drizzle/` + `drizzle/meta` (journal and snapshots); no separate document.
- L7 (2026-12-15): "y los caps no tienen miniartura o portada?" — no metadata API has per-chapter thumbnails (Kitsu `thumbnail` is null, MANGA Plus is private and Shueisha-only, first page = expiring reading link). Answer "Sí, en la 0036": volume covers become chapter thumbnails; 0036 regenerated before merge.
- L8 (2026-12-15): "aqui tengo la base de datos de produccion para que la actualices la local y hagas el backfill completo, tambien añade una actu procedural de lo que haga falta" — dump `anidev-db_..._2026-12-14T04-25-59-060Z.sql.gz` (pg_dump custom, PG 18.7). Previous local DB kept as `anidev_pre_prod_20261215` (renamed, not dropped); restore via the postgres:18 client into the PG16 container.
- L9 (2026-12-15): "Yes, set it up" — manga metadata refresh gets its own scraper run (`bun run incremental:manga`, every 6 h, 1,400 works) instead of the shared `slow` group; the backfill procedure now also spreads the 180-day refresh dates. Local backfill finished: 87,120 works, 0 dead letters.
- L10 (2026-12-15): "haz el comit y tambien el backfill en formato sql" — `scripts/db/export-manga-metadata.sh` writes the backfill as one transactional, re-appliable psql script (kept out of git: `backups/manga-metadata-backfill-2026-12-15.sql.gz` in the main checkout, 17.5 MB). Tested on a restored production dump: 1,095,049 chapters, 139,721 covers, 85,321 publication rows and 87,120 tasks in 82 s, identical to local; a second load changed no row. Production order: `bun run db:migrate` (the 2026-12-14 dump lacks 0032-0036), load the SQL, schedule `incremental:manga`. `manga-chapter-metadata-prod.sql` now refuses to run before 0032-0035, which drizzle would otherwise skip forever.
- L11 (2026-12-15): "Yes, open PRs" — master had merged its own `0036_flat_sugar_man`, so this migration was regenerated as `0037_manga_chapter_metadata` (same SQL, new journal `when`). Entries above that say 0036 mean this migration; the hand-apply guard now requires 0032-0036.
