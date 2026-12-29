/**
 * Types of the episode page blocks mapper.
 *
 * @module domains/anime/mappers/episode-page-blocks/types
 */
import type { CatalogDictionary } from '@shared/i18n/catalog/label'
import type { Locale } from '@shared/i18n/locales'
import type {
  AnimeDetails,
  AnimeEpisodeDetail,
  AnimeFullDetails,
} from '@anime/types'
import type { ItemNav } from '@player/components/item-context/types'
import type { MetaItem } from '@player/components/meta-list/types'

/** What the episode page knows when it builds its blocks. */
export interface EpisodePageBlocksInput {
  episode: AnimeEpisodeDetail
  anime: AnimeDetails
  /** Full record (score, studio…); `null` when its load failed. */
  full: AnimeFullDetails | null
  /** Watched fraction of this episode (0–1) for a signed-in viewer. */
  progress?: number
  /** Episodes around this one, from the page's episode window. */
  neighbours?: { previous?: EpisodeNeighbour; next?: EpisodeNeighbour }
  /** Watch URL of an episode number; required with `neighbours`. */
  hrefFor?: (number: number) => string
  /** Language of the drawn copy; English when missing. */
  locale?: Locale
  /** Catalog values in that language; the English ones when missing. */
  catalog?: CatalogDictionary
}

/** A neighbour episode as the episode window lists it. */
export interface EpisodeNeighbour {
  number: number
  title: string
  imageUrl?: string | null
}

/** Props of the episode's `ItemContext`. */
export interface EpisodeContextBlock {
  kind: 'episode'
  aspect: 'video'
  code: string
  title: string
  imageUrl?: string
  meta: MetaItem[]
  description: string | null
  progress?: number
  nav?: ItemNav
}

/** Props of the anime's `ParentEntityCard`. */
export interface AnimeEntityBlock {
  kind: 'anime'
  title: string
  titleEnglish?: string | null
  titleJapanese?: string | null
  altTitle?: string
  href: string
  imageUrl?: string
  meta: MetaItem[]
  genres: string[]
  synopsis: string
}

/** Both blocks of the episode page. */
export interface EpisodePageBlocks {
  context: EpisodeContextBlock
  entity: AnimeEntityBlock
}
