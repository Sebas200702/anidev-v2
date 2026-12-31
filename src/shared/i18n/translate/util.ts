/**
 * Server-side translation of interface text, keyed by the English text.
 *
 * @module shared/i18n/translate/util
 * @remarks
 * Templates read `t('Watch Now')`: English stays in the source and a missing
 * entry shows English. A test fails when a text used with `t` has no Spanish.
 * Browser scripts use `@shared/i18n/translate/client`.
 */
import { isTranslated, type Locale } from '@shared/i18n/locales'
import { format, stripSense } from '@shared/i18n/messages'
import { CLIENT_TEXTS } from './es'
import { TEXTS } from './texts'

export type Values = Record<string, string | number>

export const translator =
  (locale: Locale | undefined) =>
  (english: string, values: Values = {}): string =>
    format(
      (isTranslated(locale) && TEXTS[locale][english]) || stripSense(english),
      values
    )

/** The entries browser scripts need, for the page to embed. */
export const clientDictionary = (
  locale: Locale | undefined
): Record<string, string> =>
  isTranslated(locale)
    ? Object.fromEntries(
        CLIENT_TEXTS.map((english) => [english, TEXTS[locale][english]])
      )
    : {}
