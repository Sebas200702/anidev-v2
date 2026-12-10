/**
 * Constants of the search landing.
 *
 * @module domains/search/components/search-landing/constants
 */
import type { SearchType } from '@search/utils/search-url'

/** What each catalog counts. */
export const COUNT_UNITS: Readonly<Record<Exclude<SearchType, 'all'>, string>> =
  {
    anime: 'titles',
    manga: 'titles',
    music: 'songs',
    characters: 'characters',
    artists: 'artists',
    staff: 'people',
    studios: 'studios',
    magazines: 'magazines',
  }
