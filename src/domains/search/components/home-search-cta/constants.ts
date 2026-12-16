/**
 * Constants of the home search CTA.
 *
 * @module domains/search/components/home-search-cta/constants
 */
import { buildSearchPath, type SearchType } from '@search/utils/search-url'

/** Posters on the wall (two rows of four). */
export const HOME_SEARCH_CTA_POSTERS = 8

/** Width requested for each wall poster, in px. */
export const HOME_SEARCH_CTA_POSTER_WIDTH = 240

const facetPath = (
  type: SearchType,
  facet: { genre?: string; format?: string }
) =>
  buildSearchPath({
    type,
    genre: facet.genre ? [facet.genre] : [],
    status: [],
    format: facet.format ? [facet.format] : [],
    sort: 'popularity',
    page: 1,
  })

/** Quick filters under the prompt: popular titles of a genre or theme type. */
export const HOME_SEARCH_CTA_CHIPS = [
  { label: 'Action', href: facetPath('anime', { genre: 'Action' }) },
  { label: 'Romance', href: facetPath('anime', { genre: 'Romance' }) },
  { label: 'Fantasy', href: facetPath('anime', { genre: 'Fantasy' }) },
  {
    label: 'Slice of Life',
    href: facetPath('anime', { genre: 'Slice of Life' }),
  },
  { label: 'Openings', href: facetPath('music', { format: 'OP' }) },
  { label: 'Endings', href: facetPath('music', { format: 'ED' }) },
] as const

/** The two way-outs next to the prompt. */
export const HOME_SEARCH_CTA_ACTIONS = {
  primary: { label: 'Browse anime', href: facetPath('anime', {}) },
  secondary: { label: 'Browse manga', href: facetPath('manga', {}) },
} as const
