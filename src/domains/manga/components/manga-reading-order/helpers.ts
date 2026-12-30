/**
 * Pure helpers of the manga reading order.
 *
 * @module domains/manga/components/manga-reading-order/helpers
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import type { OrderListEntry } from '@components/order-list'
import type { ReadingOrderEntry } from '@manga/mappers/reading-order'

/**
 * A reading order title as the shared order list draws it. The facts come from
 * the entry's meta line (`Manga · 2004 · 24 vol`); unknown parts stay empty.
 */
export const toOrderListEntry = ({
  href,
  title,
  titleEnglish,
  imageUrl,
  meta,
  isCurrent,
}: ReadingOrderEntry): OrderListEntry => {
  const [type, ...facts] = meta.split(' · ')
  return {
    href,
    title,
    titleEnglish,
    imageUrl,
    year: facts.find((fact) => /^\d{4}$/.test(fact)),
    type,
    count: facts.find((fact) => fact.endsWith(' vol')),
    isCurrent,
  }
}

/**
 * "Full reading order · N" link of the Overview row.
 *
 * @param href - Reading order tab URL; absent on the tab itself
 */
export const getReadingOrderLink = (
  href: string | undefined,
  entries: readonly ReadingOrderEntry[],
  locale?: Locale
) =>
  href
    ? {
        viewAllHref: href,
        viewAllLabel: translator(locale)('Full reading order · {count}', {
          count: entries.length,
        }),
      }
    : {}
