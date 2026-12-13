/**
 * Parental `safe` floor of the printed-media detail queries.
 *
 * @module domains/manga/repositories/manga-details/filters
 */
import { db } from '@db/client'
import { manga } from '@db/schemas/manga'
import { mangaGenre, mangaRelation } from '@db/schemas/manga-relations'
import { genre as genreTable } from '@db/schemas/anime-taxonomy'
import { ADULT_MANGA_GENRES } from '@manga/constants'
import { and, eq, inArray, notInArray, type SQL } from 'drizzle-orm'

/** Ids of the works tagged with an adult genre (`Hentai`, `Erotica`). */
const adultMangaIds = () =>
  db
    .select({ id: mangaGenre.mangaId })
    .from(mangaGenre)
    .innerJoin(genreTable, eq(genreTable.malId, mangaGenre.genreId))
    .where(inArray(genreTable.name, [...ADULT_MANGA_GENRES]))

/**
 * Whether the `manga` row in scope is an adult work (`Hentai`, `Erotica`).
 *
 * @remarks For queries that must classify a row before dropping it.
 */
export const isAdultMangaCondition = (): SQL =>
  inArray(manga.malId, adultMangaIds())

/**
 * Detail lookup of one non-adult work.
 *
 * @param mangaId - MyAnimeList id of the work
 * @remarks An adult work reads as missing (`MANGA_NOT_FOUND`).
 */
export const buildMangaDetailFilter = (mangaId: number): SQL =>
  and(eq(manga.malId, mangaId), notInArray(manga.malId, adultMangaIds())) as SQL

/**
 * Relations of a work, minus the adult works they point to.
 *
 * @param mangaId - MyAnimeList id of the parent work
 */
export const buildRelatedFilter = (mangaId: number): SQL =>
  and(
    eq(mangaRelation.mangaId, mangaId),
    notInArray(mangaRelation.relatedMangaId, adultMangaIds())
  ) as SQL
