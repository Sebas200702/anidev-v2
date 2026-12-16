/**
 * Loaders of the anime and manga cards.
 *
 * @module domains/seo/services/og-image/loaders/catalog
 */
import {
  ADULT_GENRES,
  ADULT_GENRES_WHEN_UNRATED,
  ADULT_RATINGS,
} from '@anime/constants'
import { animeFullService } from '@anime/services/anime-full'
import { ADULT_MANGA_GENRES } from '@manga/constants'
import { mangaFullService } from '@manga/services/manga-full'
import { buildMediaUrl } from '@media/mappers/media-url'
import { cleanFacts, countFact, orNotFound } from './helpers'
import type { OgSource } from './types'

const hasAny = (names: string[], banned: readonly string[]) =>
  names.some((name) => banned.includes(name))

const score = (value: number | null) =>
  value ? `Score ${value.toFixed(2)}` : undefined

/** Anime card data; adult titles are flagged unsafe. */
export const loadAnimeSource = async (id: number): Promise<OgSource> => {
  const { value: anime } = await orNotFound(() =>
    animeFullService.getAnimeFullByMalId(id)
  )
  const genres = anime.genres.map(({ name }) => name)
  const unsafe =
    (anime.rating !== null && ADULT_RATINGS.some((r) => r === anime.rating)) ||
    hasAny(genres, ADULT_GENRES) ||
    (anime.rating === null && hasAny(genres, ADULT_GENRES_WHEN_UNRATED))
  return {
    title: anime.title,
    facts: cleanFacts([
      anime.type,
      anime.year,
      countFact(anime.episodes, 'episode'),
      score(anime.score),
    ]),
    posterUrl: buildMediaUrl({
      entity: 'anime',
      type: 'poster',
      size: 'large',
      entity_id: id,
    }),
    shape: 'portrait',
    unsafe,
  }
}

/** Manga card data; adult titles are flagged unsafe. */
export const loadMangaSource = async (id: number): Promise<OgSource> => {
  const { value: manga } = await orNotFound(() =>
    mangaFullService.getMangaFullByMalId(id)
  )
  const genres = manga.genres.map(({ name }) => name)
  return {
    title: manga.title,
    facts: cleanFacts([
      manga.type,
      manga.year,
      countFact(manga.chapters, 'chapter'),
      score(manga.score),
    ]),
    posterUrl: buildMediaUrl({
      entity: 'manga',
      type: 'cover',
      size: 'large',
      entity_id: id,
    }),
    shape: 'portrait',
    unsafe: hasAny(genres, ADULT_MANGA_GENRES),
  }
}
