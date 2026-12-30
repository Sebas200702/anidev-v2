/**
 * Eyebrow and summary text of the search page header.
 *
 * @module domains/search/components/search-header/header-text
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { SEARCH_TYPE_LABELS } from '@search/constants'
import type { LandingView } from '@search/services/search-page'
import { buildSearchSummary } from '@search/utils/search-metadata'
import type { SearchUrlState } from '@search/utils/search-url'
import { groupNumber } from '@shared/i18n/format/number'

interface SummaryInput {
  landing?: LandingView
  records: number
  state: SearchUrlState | null
  total: number
  pageCount: number
  chips: { label: string; facet: string }[]
  catalogCount?: number
  locale?: Locale
}

/** Breadcrumb-style label above the heading. */
export const buildEyebrow = (state: SearchUrlState | null, locale?: Locale) => {
  const t = translator(locale)
  if (!state) return t('Search')
  const catalog =
    state.type === 'all' ? t('All catalogs') : t(SEARCH_TYPE_LABELS[state.type])
  return `${t('Search')} / ${catalog}`
}

export const buildSummary = ({
  landing,
  records,
  state,
  total,
  pageCount,
  chips,
  catalogCount,
  locale,
}: SummaryInput) => {
  if (landing) {
    return translator(locale)(
      '{records} records · {count} catalogs · type 3 letters to start',
      {
        records: groupNumber(locale, records),
        count: landing.counts.length,
      }
    )
  }
  if (!state) return undefined
  return buildSearchSummary({
    total,
    page: state.page,
    pageCount,
    chips,
    catalogs: catalogCount,
    locale,
  })
}
