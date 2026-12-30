/**
 * {@link Words} for server rendering.
 *
 * @module domains/search/utils/server-words/util
 */
import type { Words } from '@search/utils/localize-row'
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { localizeNumber } from '@shared/i18n/format/number'

export const serverWords = (locale: Locale | undefined): Words => ({
  text: translator(locale),
  value: (stored) => catalogLabel(catalogDictionary(locale), stored),
  number: (english) => localizeNumber(locale, english),
})
