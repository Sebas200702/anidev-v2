/**
 * Types of the home shelves composition.
 *
 * @module domains/search/services/home-shelves/types
 */
import type { AnimeCard } from '@anime/types'
import type { MangaCard } from '@manga/types'
import type { MusicCard } from '@music/types'
import type { HomeShelf } from '@utils/home-shelf'

/** A shelf of any catalog, discriminated by `kind`. */
export type AnyHomeShelf =
  | (HomeShelf<AnimeCard> & { kind: 'anime' })
  | (HomeShelf<MangaCard> & { kind: 'manga' })
  | (HomeShelf<MusicCard> & { kind: 'music' })
