/**
 * Types of the song page blocks mapper.
 *
 * @module domains/music/mappers/song-page-blocks/types
 */
import type { ArtistDetail, MusicCard } from '@music/types'
import type { AnimeThemeWithCredits } from '@music/types/music-db-types'
import type { ItemNav } from '@player/components/item-context/types'
import type { MetaItem } from '@player/components/meta-list/types'
import type { OrderPathEntry } from '@components/order-path'
import type { SearchResultRow } from '@search/mappers/search-result-row'
import type { Locale } from '@shared/i18n/locales'

/** What the song page knows when it builds its blocks. */
export interface SongPageBlocksInput {
  musicId: number
  title: string
  /** `OP`, `ED` or `UNK`. */
  typeCode: string
  /** Credited artists, already joined. */
  artistNames: string
  coverUrl?: string
  versions: number
  album?: string | null
  /** `YYYY-MM-DD`. */
  releaseDate?: string | null
  anime?: { title: string; href: string; imageUrl?: string }
  /** Themes of the song's anime, for the neighbour cards. */
  themes: readonly AnimeThemeWithCredits[]
  /** Small cover URL of a song id. */
  coverFor: (musicId: number) => string
  artist: ArtistDetail | null
  artistHref?: string
  artistSongs: readonly MusicCard[]
  /** Language of the drawn copy; English without one. */
  locale?: Locale
}

/** Props of the song's `ItemContext`. */
export interface SongContextBlock {
  kind: 'song'
  aspect: 'square'
  code: string
  title: string
  imageUrl?: string
  meta: MetaItem[]
  description: null
  nav: ItemNav
}

/** Props of the artist's `ParentEntityCard`. */
export interface ArtistEntityBlock {
  kind: 'artist'
  title: string
  href: string
  imageUrl?: string
  meta: MetaItem[]
  synopsis: string | null
}

/** The themes of the song's anime as a numbered path. */
export interface SongThemePath {
  anime: { title: string; href: string; imageUrl: string; summary: string }
  /** `You're on 2 of 13, openings first`. */
  note: string
  entries: OrderPathEntry[]
  /** The song card of each entry, in the same order. */
  rows: SearchResultRow[]
}

/** Blocks of the song page; no entity without an artist record. */
export interface SongPageBlocks {
  context: SongContextBlock
  themePath?: SongThemePath
  entity?: ArtistEntityBlock
  /** Other songs of the artist, shown beside the artist. */
  artistRows: SearchResultRow[]
}
