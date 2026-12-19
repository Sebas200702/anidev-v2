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
import { ogAnimeCardService } from '@anime/services/og-anime-card'
import type { OgAnimeCard } from '@anime/services/og-anime-card'
import { ADULT_MANGA_GENRES } from '@manga/constants'
import { ogMangaCardService } from '@manga/services/og-manga-card'
import { buildMangaKicker, buildMangaStat } from '@manga/utils/manga-page'
import { buildMediaUrl } from '@media/mappers/media-url'
import type { OgSong, OgStat } from '@seo/services/og-image/types'
import { cleanFacts, countFact, orNotFound } from './helpers'
import type { OgSource } from './types'

const hasAny = (names: string[], banned: readonly string[]) =>
  names.some((name) => banned.includes(name))

const QUOTES = /^["“]|["”]$/g

/** Openings then endings, as the music tab lists them. */
const toSongs = (music: OgAnimeCard['music']): OgSong[] =>
  buildMusicRows(music ?? { openings: [], endings: [] })
    .filter((row) => row.badge === 'OP' || row.badge === 'ED')
    .map((row) => ({
      badge: row.badge as OgSong['badge'],
      title: row.title.replace(QUOTES, ''),
      artist: row.subtitle ?? '',
    }))

/** Score box of the anime hero: score with the rank as its note. */
const animeStat = ({ score, rank }: OgAnimeCard): OgStat | undefined => {
  const value = formatScore(score)
  if (!value) return undefined
  const note = rank != null && rank > 0 ? `Rank #${rank}` : undefined
  return { label: 'Score', value, isScore: true, note }
}

/**
 * Anime card data; adult titles are flagged unsafe.
 *
 * @remarks Loads the narrow card, not the full page payload; the music
 * themes only when the card is the music tab's.
 */
export const loadAnimeSource = async (
  id: number,
  tab?: string
): Promise<OgSource> => {
  const anime = await orNotFound(() =>
    ogAnimeCardService.getCard(id, { withMusic: tab === 'music' })
  )
  const genres = anime.genres
  const unsafe =
    (anime.rating !== null &&
      (ADULT_RATINGS as readonly string[]).includes(anime.rating)) ||
    hasAny(genres, ADULT_GENRES) ||
    (anime.rating === null && hasAny(genres, ADULT_GENRES_WHEN_UNRATED))
  const studios = anime.studios
  return {
    title: anime.title,
    kicker: buildHeroMeta(anime).join(' · ') || undefined,
    facts: cleanFacts([
      countFact(anime.episodes, 'episode'),
      studios.slice(0, 2).join(', '),
      anime.source && anime.source !== 'Unknown' ? anime.source : undefined,
    ]),
    stat: animeStat(anime),
    genres: genres.slice(0, 3),
    stats: {
      episodes: anime.episodes ?? 0,
      openings: anime.music?.openings.length ?? 0,
      endings: anime.music?.endings.length ?? 0,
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

/**
 * Manga card data; adult titles are flagged unsafe.
 *
 * @remarks Loads the work and its genres only; tab cards hide the genres.
 */
export const loadMangaSource = async (
  id: number,
  tab?: string
): Promise<OgSource> => {
  const manga = await orNotFound(() =>
    ogMangaCardService.getCard(id, { withGenres: !tab })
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
