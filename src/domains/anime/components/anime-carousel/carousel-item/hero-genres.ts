/**
 * Genre tags a hero slide shows.
 *
 * @module domains/anime/components/anime-carousel/carousel-item/hero-genres
 * @remarks
 * A long genre list wraps into extra rows and pushes the hero copy out of
 * shape, so only the first {@link MAX_HERO_GENRES} are kept.
 */
import { MAX_HERO_GENRES } from '@anime/components/anime-carousel/consts'

/** First {@link MAX_HERO_GENRES} genres, or none without a list. */
export const pickHeroGenres = <T>(genres: T[] | undefined): T[] =>
  Array.isArray(genres) ? genres.slice(0, MAX_HERO_GENRES) : []
