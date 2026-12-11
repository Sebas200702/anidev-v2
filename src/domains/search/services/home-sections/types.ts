/**
 * Types of the home sections composition.
 *
 * @module domains/search/services/home-sections/types
 */
import type { AnimeFeature } from '@anime/types'
import type { AnyHomeShelf } from '@search/services/home-shelves'
import type { TrendingEntry } from '@search/services/home-trending'

/** One section below the home hero, discriminated by `group`. */
export type HomeSection =
  | { group: 'shelf'; shelf: AnyHomeShelf }
  | { group: 'spotlight'; feature: AnimeFeature }
  | { group: 'banner'; feature: AnimeFeature }
  | { group: 'dossier'; entries: TrendingEntry[] }
