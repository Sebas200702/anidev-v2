/**
 * Parental `safe` floor of the printed-media detail queries.
 *
 * @module domains/manga/repositories/manga-details/filters
 * @remarks
 * Reads the stored `manga.is_adult` flag (kept in sync with the `Hentai` /
 * `Erotica` genres by database triggers) instead of resolving the genre
 * tags on every call.
 */
import { manga } from '@db/schemas/manga'
import { mangaRelation } from '@db/schemas/manga-relations'
import { and, eq, not, sql, type SQL } from 'drizzle-orm'

/**
 * Whether the `manga` row in scope is an adult work (`Hentai`, `Erotica`).
 *
 * @remarks For queries that must classify a row before dropping it.
 */
export const isAdultMangaCondition = (): SQL => sql`${manga.isAdult}`

/**
 * Detail lookup of one non-adult work.
 *
 * @param mangaId - MyAnimeList id of the work
 * @remarks An adult work reads as missing (`MANGA_NOT_FOUND`).
 */
export const buildMangaDetailFilter = (mangaId: number): SQL =>
  and(eq(manga.malId, mangaId), not(manga.isAdult)) as SQL

/**
 * Relations of a work, minus the adult works they point to.
 *
 * @param mangaId - MyAnimeList id of the parent work
 * @remarks The query must join `manga` on `related_manga_id` (the target row
 * carries the flag); a relation to a missing work is dropped by that join.
 */
export const buildRelatedFilter = (mangaId: number): SQL =>
  and(eq(mangaRelation.mangaId, mangaId), not(manga.isAdult)) as SQL
