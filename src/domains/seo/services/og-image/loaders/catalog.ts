/**
 * Loaders of the anime and manga cards.
 *
 * @module domains/seo/services/og-image/loaders/catalog
 * @remarks Kicker and stat box come from the page's own hero builders, so
 * the card prints exactly what the page prints.
 */
import {
  ADULT_GENRES,
  ADULT_GENRES_WHEN_UNRATED,
  ADULT_RATINGS,
} from '@anime/constants'
import { buildMusicRows } from '@anime/components/anime-music/helpers'
import {
  buildHeroMeta,
  formatScore,
} from '@anime/components/anime-hero/helpers'
import { animeFullService } from '@anime/services/anime-full'
import { ADULT_MANGA_GENRES } from '@manga/constants'
import { mangaFullService } from '@manga/services/manga-full'
import { buildMangaKicker, buildMangaStat } from '@manga/utils/manga-page'
import { buildMediaUrl } from '@media/mappers/media-url'
import type { AnimeFullDetails } from '@anime/types'
import type { OgSong, OgStat } from '../types'
import { cleanFacts, countFact, orNotFound } from './helpers'
import type { OgSource } from './types'

const hasAny = (names: string[], banned: readonly string[]) =>
  names.some((name) => banned.includes(name))

const QUOTES = /^["“]|["”]$/g

/** Openings then endings, as the music tab lists them. */
const toSongs = (music: AnimeFullDetails['music']): OgSong[] =>
  buildMusicRows(music)
    .filter((row) => row.badge === 'OP' || row.badge === 'ED')
    .map((row) => ({
      badge: row.badge as OgSong['badge'],
      title: row.title.replace(QUOTES, ''),
      artist: row.subtitle ?? '',
    }))

/** Score box of the anime hero: score with the rank as its note. */
const animeStat = ({ score, rank }: AnimeFullDetails): OgStat | undefined => {
  const value = formatScore(score)
  if (!value) return undefined
  const note = rank != null && rank > 0 ? `Rank #${rank}` : undefined
  return { label: 'Score', value, isScore: true, note }
}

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
  const studios = anime.producers
    .filter(({ role }) => role === 'studio')
    .map(({ name }) => name)
  return {
    title: anime.title,
    kicker: buildHeroMeta(anime).join(' · ') || undefined,
    facts: cleanFacts([
      countFact(anime.episodes, 'episode'),
      studios.slice(0, 2).join(', '),
      anime.source && anime.source !== 'Unknown' ? anime.source : undefined,
    ]),
    stat: animeStat(anime),
    cta: 'Watch Now',
    genres: genres.slice(0, 3),
    stats: {
      episodes: anime.episodes ?? 0,
      openings: anime.music.openings.length,
      endings: anime.music.endings.length,
    },
    songs: toSongs(anime.music),
    posterUrl: buildMediaUrl({
      entity: 'anime',
      type: 'poster',
      size: 'large',
      entity_id: id,
    }),
    backdropUrl: buildMediaUrl({
      entity: 'anime',
      type: 'banner',
      entity_id: id,
    }),
    shape: 'poster',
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
    kicker: buildMangaKicker(manga) || undefined,
    facts: cleanFacts([
      countFact(manga.chapters, 'chapter'),
      countFact(manga.volumes, 'volume'),
      manga.titleEnglish !== manga.title ? manga.titleEnglish : undefined,
    ]),
    stat: buildMangaStat(manga),
    cta: 'Start Reading',
    genres: genres.slice(0, 3),
    stats: { chapters: manga.chapters ?? 0 },
    posterUrl: buildMediaUrl({
      entity: 'manga',
      type: 'cover',
      size: 'large',
      entity_id: id,
    }),
    shape: 'poster',
    unsafe: hasAny(genres, ADULT_MANGA_GENRES),
  }
}
