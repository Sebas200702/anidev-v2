/**
 * Display labels of closed-vocabulary facet values.
 *
 * @module domains/search/utils/search-links/chip-labels
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { SEARCH_PROVIDER_LABELS } from '@search/constants'
import type { SearchType } from '@search/utils/search-url'

const capitalize = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).replaceAll('-', ' ')

/** Label of a closed slug (`op`, `voice-actor`, `publishing`, …). */
export const getClosedLabel = (
  type: SearchType,
  key: string,
  slug: string,
  locale?: Locale
): string => {
  const t = translator(locale)
  if (key === 'format') {
    const code = slug.toUpperCase()
    if (type === 'artists') return t('Sings {code}', { code })
    if (type === 'music') return code === 'OP' ? t('Openings') : t('Endings')
    // Title formats: short codes are acronyms (TV, OVA, ONA).
    return slug.length <= 3 ? code : capitalize(slug.replaceAll('_', '-'))
  }
  if (key === 'listen')
    return t('On {store}', {
      store: SEARCH_PROVIDER_LABELS[slug] ?? capitalize(slug),
    })
  if (key === 'status' && slug === 'publishing') return t('Publishing now')
  return capitalize(slug)
}

/** Label of a `decade-<year>` value for the catalog it filters. */
export const getDecadeLabel = (
  type: SearchType,
  decade: number,
  locale?: Locale
): string => {
  const t = translator(locale)
  return type === 'staff'
    ? t('Born in the {decade}s', { decade })
    : t('Founded in the {decade}s', { decade })
}

/** Label of a `min-<n>` value for the catalog it filters. */
export const getMinLabel = (
  type: SearchType,
  min: number,
  locale?: Locale
): string => {
  const t = translator(locale)
  return type === 'artists'
    ? t('{count}+ songs', { count: min })
    : t('{count}+ titles', { count: min })
}
