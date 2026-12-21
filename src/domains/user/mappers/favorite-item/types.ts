/**
 * @module domains/user/mappers/favorite-item/types
 */
import type { AnimeCard } from '@anime/types'
import type { MangaCard } from '@manga/types'
import type { USER_INTERESTS } from '@user/constants'

export type FavoriteType = (typeof USER_INTERESTS)[number]

/** One thing a user can mark as a favourite, ready to render. */
export interface FavoriteItem {
  /** `<type>:<id>`. */
  key: string
  title: string
  /** Optional English title variant for the user's title language preference (`data-title-en`). */
  titleEnglish?: string | null
  /** Optional Japanese title variant for the user's title language preference (`data-title-ja`). */
  titleJapanese?: string | null
  /** Performers of a song, empty for the rest. */
  artist: string
  meta: string
  imageUrl: string
  /** One decimal, or empty without a score. */
  score: string
}

export interface FavoriteGroup {
  title: string
  items: FavoriteItem[]
}

/** The card fields used, so list, search and stored rows all fit. */
export type AnimeFavoriteInput = Pick<
  AnimeCard,
  | 'malId'
  | 'title'
  | 'titleEnglish'
  | 'titleJapanese'
  | 'imageUrl'
  | 'score'
  | 'type'
  | 'year'
  | 'episodes'
>
export type MangaFavoriteInput = Pick<
  MangaCard,
  | 'malId'
  | 'title'
  | 'titleEnglish'
  | 'titleJapanese'
  | 'imageUrl'
  | 'score'
  | 'type'
  | 'year'
  | 'chapters'
>
export interface MusicFavoriteInput {
  id: number
  title: string
  coverUrl: string
  artists: { name: string }[]
  anime?: { title: string } | null
}
