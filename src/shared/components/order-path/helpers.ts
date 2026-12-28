/**
 * Pure helpers of the order path.
 *
 * @module shared/components/order-path/helpers
 */
import { translator } from '@shared/i18n/translate'
import type { Locale } from '@shared/i18n/locales'
import type { OrderPathEntry } from './types'

/**
 * "You're on 7 of 9, in publication order", or the size of the path when no
 * title is the current one.
 */
export const getOrderPathNote = (
  entries: readonly OrderPathEntry[],
  orderName = 'order',
  locale?: Locale
): string => {
  const t = translator(locale)
  const order = t(orderName)
  const current = entries.find(({ isCurrent }) => isCurrent)?.position
  return current
    ? t("You're on {current} of {total}, in {order}", {
        current,
        total: entries.length,
        order,
      })
    : t('{total} titles, in {order}', { total: entries.length, order })
}
