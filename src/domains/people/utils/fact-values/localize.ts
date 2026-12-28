/**
 * Closed fact values (occupations, instruments, genres, colors) as drawn.
 *
 * @module domains/people/utils/fact-values/localize
 * @remarks A value without an entry shows as stored.
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

/** Never pass names: only kinds that hold common words. */
export const localizeFactWords = (
  locale: Locale | undefined,
  values: string[] | undefined
): string[] | undefined => {
  const t = translator(locale)
  return values?.map((value) => t(value))
}
