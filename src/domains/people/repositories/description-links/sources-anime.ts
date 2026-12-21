/**
 * Anime entries of the link source table.
 *
 * @module domains/people/repositories/description-links/sources-anime
 */
import { anime } from '@db/schemas/anime'
import { animeExternalIds } from '@db/schemas/anime-external'
import { sql } from 'drizzle-orm'
import type { LinkProvider } from '@utils/rich-text'
import { external, own, type LinkSource } from './source-builders'

const animeVisible = sql`NOT ${anime.isAdult}`
const A = animeExternalIds

/** Anime providers to their source. */
export const ANIME_SOURCES: Partial<Record<LinkProvider, LinkSource>> = {
  mal: own(anime, anime.malId, anime.title, animeVisible),
  anilist: external(
    A,
    A.anilistId,
    A.animeId,
    anime,
    anime.malId,
    anime.title,
    animeVisible
  ),
  kitsu: external(
    A,
    A.kitsuId,
    A.animeId,
    anime,
    anime.malId,
    anime.title,
    animeVisible
  ),
  ann: external(
    A,
    A.annId,
    A.animeId,
    anime,
    anime.malId,
    anime.title,
    animeVisible
  ),
  tmdb: external(
    A,
    A.tmdbId,
    A.animeId,
    anime,
    anime.malId,
    anime.title,
    animeVisible
  ),
  tvdb: external(
    A,
    A.tvdbId,
    A.animeId,
    anime,
    anime.malId,
    anime.title,
    animeVisible
  ),
  animethemes: external(
    A,
    A.animeThemesSlug,
    A.animeId,
    anime,
    anime.malId,
    anime.title,
    animeVisible
  ),
}
