/**
 * Reading of the minimum-score slider.
 *
 * @module domains/search/components/search-filters/range-reading
 */

import { clientText } from '@shared/i18n/translate/client'

/** `0` → `Any score`, `8.5` → `8.5 and up`. */
export const formatRangeReading = (value: number): string =>
  value > 0
    ? clientText('{score} and up', { score: value })
    : clientText('Any score')
