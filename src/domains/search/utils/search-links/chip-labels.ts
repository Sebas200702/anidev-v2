/**
 * Display labels of closed-vocabulary facet values.
 *
 * @module domains/search/utils/search-links/chip-labels
 */
import { SEARCH_PROVIDER_LABELS } from '@search/constants'
import type { SearchType } from '@search/utils/search-url'

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).replaceAll('-', ' ')

/** Label of a closed slug (`op`, `voice-actor`, `publishing`, …). */
export const getClosedLabel = (
  type: SearchType,
  key: string,
  slug: string
): string => {
  if (key === 'format') {
    const code = slug.toUpperCase()
    if (type === 'artists') return `Sings ${code}`
    if (type === 'music') return code === 'OP' ? 'Openings' : 'Endings'
    // Title formats: short codes are acronyms (TV, OVA, ONA).
    return slug.length <= 3 ? code : capitalize(slug.replaceAll('_', '-'))
  }
  if (key === 'listen')
    return `On ${SEARCH_PROVIDER_LABELS[slug] ?? capitalize(slug)}`
  if (key === 'status' && slug === 'publishing') return 'Publishing now'
  return capitalize(slug)
}

/** Label of a `decade-<year>` value for the catalog it filters. */
export const getDecadeLabel = (type: SearchType, decade: number): string =>
  type === 'staff' ? `Born in the ${decade}s` : `Founded in the ${decade}s`

/** Label of a `min-<n>` value for the catalog it filters. */
export const getMinLabel = (type: SearchType, min: number): string =>
  type === 'artists' ? `${min}+ songs` : `${min}+ titles`
