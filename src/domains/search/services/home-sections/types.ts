/**
 * Types of the home sections composition.
 *
 * @module domains/search/services/home-sections/types
 */
import type { AnimeFeature } from '@anime/types'
import type { AnyHomeShelf } from '@search/services/home-shelves'
import type { TrendingEntry } from '@search/mappers/home-trending'

/**
 * One section below the home hero, discriminated by `group`. `key` names it
 * for the preferences; it never depends on the shuffled order.
 */
export type HomeSection =
  | { group: 'shelf'; key: string; shelf: AnyHomeShelf }
  | { group: 'spotlight'; key: string; feature: AnimeFeature }
  | { group: 'banner'; key: string; feature: AnimeFeature }
  | { group: 'dossier'; key: string; entries: TrendingEntry[] }
