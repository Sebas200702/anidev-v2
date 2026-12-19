/**
 * Private helpers of the anime list repository: card columns, the empty-page
 * short-circuit and the genre name to id lookup.
 *
 * @module domains/anime/repositories/anime-list/list-helpers
 */
import { db } from '@db/client'
import { anime } from '@db/schemas/anime'
import { genre as genreTable } from '@db/schemas/anime-taxonomy'
import { ADULT_GENRES } from '@anime/constants'
import type { AnimeListFilterParams } from './filters'
import { inArray } from 'drizzle-orm'

/**
 * Columns {@link mapAnimeCard} reads; the long `synopsis`/`background` text
 * is never selected for list pages (~80% of a row's bytes).
 */
export const ANIME_CARD_COLUMNS = {
  malId: anime.malId,
  title: anime.title,
  titleEnglish: anime.titleEnglish,
  titleJapanese: anime.titleJapanese,
  score: anime.score,
  type: anime.type,
  status: anime.status,
  year: anime.year,
  season: anime.season,
  episodes: anime.episodes,
  rank: anime.rank,
}

/**
 * Whether the safe floor already excludes everything the genre filter keeps.
 *
 * @remarks
 * Every anime tagged with an {@link ADULT_GENRES} genre is flagged adult, so
 * when all requested genres are such genres the safe list is empty. Without
 * this the planner walks the score index looking for rows that never come
 * (`Hentai`: 1.2 → 35 ms for an empty page). An unset variant is `safe`.
 */
export const isEmptyUnderSafeFloor = ({
  genre,
  parentalVariant,
}: AnimeListFilterParams): boolean =>
  parentalVariant !== 'full' &&
  !!genre?.length &&
  genre.every((name) => (ADULT_GENRES as readonly string[]).includes(name))

/**
 * Resolves the requested genre names to `genre` ids.
 *
 * @remarks
 * A separate lookup on the tiny `genre` table keeps the ids literal in the
 * list query, so the planner walks the sort index and probes `anime_genre`
 * per row (a name subquery made it aggregate the whole genre first).
 */
export const withGenreIds = async (
  params: AnimeListFilterParams
): Promise<AnimeListFilterParams> => {
  if (!params.genre?.length) return params
  const rows = await db
    .select({ malId: genreTable.malId })
    .from(genreTable)
    .where(inArray(genreTable.name, params.genre))
  return { ...params, genreIds: rows.map(({ malId }) => malId) }
}
