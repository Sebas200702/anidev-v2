/**
 * Constants of the home trending dossier.
 *
 * @module domains/search/components/home-dossier/constants
 */
import type { TrendingKind } from '@search/mappers/home-trending'
import type { SearchType } from '@search/utils/search-url'
/** Heading copy of the block. */
export const DOSSIER_HEADING = { title: 'Trending now', kanji: '話題' } as const

/** Label of each catalog. */
export const DOSSIER_KINDS: Readonly<Record<TrendingKind, { label: string }>> =
  {
    anime: { label: 'Anime' },
    manga: { label: 'Manga' },
    character: { label: 'Character' },
    music: { label: 'Music' },
    artist: { label: 'Artist' },
    studio: { label: 'Studio' },
    magazine: { label: 'Magazine' },
    staff: { label: 'Staff' },
  }

/** Search listing a catalog's most popular entries ("Top …" action). */
export const DOSSIER_TOP_SEARCH: Readonly<
  Record<TrendingKind, { type: SearchType; sort: string }>
> = {
  anime: { type: 'anime', sort: 'popularity' },
  manga: { type: 'manga', sort: 'popularity' },
  character: { type: 'characters', sort: 'favorites' },
  music: { type: 'music', sort: 'popularity' },
  artist: { type: 'artists', sort: 'songs' },
  studio: { type: 'studios', sort: 'titles' },
  magazine: { type: 'magazines', sort: 'titles' },
  staff: { type: 'staff', sort: 'favorites' },
}

/** Facts shown per entry: two columns of three. */
export const DOSSIER_MAX_FIELDS = 6
