/**
 * An anime, a manga or a song as a TV card prints it.
 *
 * @module domains/tv/utils/card-data/util
 * @remarks
 * The one place that knows the three catalogs: the home, the server results
 * and the live results of the search all draw from it.
 */
import type { AnimeCard } from '@anime/types'
import type { MangaCard } from '@manga/types'
import type { MusicCard } from '@music/types'
import { localizeNumber } from '@shared/i18n/format/number'
import type { Locale } from '@shared/i18n/locales'
import { tvAnimeHref, tvMangaHref, tvMusicHref } from '@tv/utils/tv-href'

/** Catalogs of TV mode, in the order the rails appear. */
export const TV_CATALOGS = ['anime', 'manga', 'music'] as const
export type TvCatalog = (typeof TV_CATALOGS)[number]

export interface TvCardData {
  href: string
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  imageUrl: string
  meta: string
  /** Wide for a scene, square for a song or an artist. */
  shape: 'poster' | 'square' | 'wide'
  /** Place in a list that counts, from 1. */
  rank?: number
  /** Hooks for the script of a page. */
  attrs?: Record<`data-${string}`, string | number | undefined>
  /** The work of the page itself, in a list that includes it. */
  isCurrent?: boolean
}

/** A titled row of cards. */
export interface TvRailData {
  title: string
  items: TvCardData[]
}

interface CatalogCards {
  anime: AnimeCard
  manga: MangaCard
  music: MusicCard
}

/** Score and year: what tells two titles with the same name apart. */
const getMeta = (
  { score, year }: { score?: number | null; year?: number | null },
  locale?: Locale
): string =>
  [score && `★ ${localizeNumber(locale, String(score))}`, year || '']
    .filter(Boolean)
    .join(' · ')

const mapTitle = (
  card: AnimeCard | MangaCard,
  href: string,
  locale?: Locale
): TvCardData => ({
  href,
  title: card.title,
  titleEnglish: card.titleEnglish,
  titleJapanese: card.titleJapanese,
  imageUrl: card.imageUrl,
  meta: getMeta(card, locale),
  shape: 'poster',
})

const mapSong = (song: MusicCard): TvCardData => ({
  href: tvMusicHref(song.id),
  title: song.title,
  imageUrl: song.coverUrl,
  meta: [song.artists.map(({ name }) => name).join(', '), song.anime?.title]
    .filter(Boolean)
    .join(' · '),
  shape: 'square',
})

/**
 * Cards of one catalog. Songs without audio are left out: their page would
 * have nothing to play.
 */
export const mapTvCards = <Kind extends TvCatalog>(
  catalog: Kind,
  list: readonly CatalogCards[Kind][],
  locale?: Locale
): TvCardData[] => {
  if (catalog === 'music')
    return (list as readonly MusicCard[])
      .filter(({ isPlayable }) => isPlayable)
      .map(mapSong)
  const toHref = catalog === 'anime' ? tvAnimeHref : tvMangaHref
  return (list as readonly (AnimeCard | MangaCard)[]).map((card) =>
    mapTitle(card, toHref(card.malId), locale)
  )
}
