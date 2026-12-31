/**
 * Text summary of the publication status bar.
 *
 * @module domains/producer/components/status-stack/helpers
 */
import type { StatusSegment } from '@producer/mappers/producer-page'
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import type { Locale } from '@shared/i18n/locales'
import { groupNumber } from '@shared/i18n/format/number'

/**
 * `1,061 finished, 63 publishing` for the accessible name of the bar.
 *
 * @param segments - Series per state; empty ones are skipped
 * @returns The comma-separated summary, empty without series
 */
export const getStatusSummary = (
  segments: StatusSegment[],
  locale?: Locale
): string =>
  segments
    .filter(({ count }) => count > 0)
    .map(
      ({ count, label }) =>
        `${groupNumber(locale, count)} ${catalogLabel(
          catalogDictionary(locale),
          label
        ).toLowerCase()}`
    )
    .join(', ')
