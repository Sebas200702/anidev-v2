/**
 * Grid classes and row layouts of the search results.
 *
 * @module domains/search/components/search-results/constants
 */
import type { CatalogSearchResult } from '@search/services/catalog-search'
import type { SearchRowLayout } from './types'

/** Anime posters and manga covers. */
export const POSTER_GRID =
  'poster-grid grid grid-cols-2 gap-x-4.5 gap-y-6 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6'

/** Portrait cards of characters, artists and staff. */
export const PORTRAIT_GRID =
  'grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 2xl:grid-cols-8'

/** Grid of each row layout. */
export const ROW_GRIDS: Record<SearchRowLayout, string> = {
  books: POSTER_GRID,
  songs:
    'grid grid-cols-2 gap-x-4 gap-y-6 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5',
  people: PORTRAIT_GRID,
  list: 'divide-border flex flex-col divide-y',
}

/**
 * Rendered cover width (`<img sizes>`) per row layout, following the grid
 * columns above (books cap at `max-w-60`, song tiles fill their cell).
 */
export const COVER_SIZES: Record<SearchRowLayout, string | undefined> = {
  books:
    '(min-width: 1280px) 16vw, (min-width: 1024px) 24vw, (min-width: 640px) 32vw, 48vw',
  songs:
    '(min-width: 1280px) 18vw, (min-width: 1024px) 24vw, (min-width: 768px) 32vw, 48vw',
  people: undefined,
  list: undefined,
}

/** The list view: a divided list; song rows have their own rule colour. */
export const LIST_VIEW_CLASSES = {
  songs:
    'divide-neutral-800 hidden flex-col divide-y max-md:flex group-has-[#search-view-list:checked]/results:flex',
  rows: 'divide-border hidden flex-col divide-y max-md:flex group-has-[#search-view-list:checked]/results:flex',
} as const

/** How each non-anime, non-character catalog draws its rows. */
export const ROW_LAYOUTS: Record<
  Exclude<CatalogSearchResult['type'], 'anime' | 'characters'>,
  SearchRowLayout
> = {
  manga: 'books',
  music: 'songs',
  artists: 'people',
  staff: 'people',
  studios: 'list',
  magazines: 'list',
}

/** Rows inside the first viewport on both screens; loaded eagerly. */
export const FIRST_ROWS = 4
