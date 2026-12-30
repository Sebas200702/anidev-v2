/**
 * @module domains/anime/components/anime-episodes/date
 */
import { isTranslated, type Locale } from '@shared/i18n/locales'

/** Redraws the source air date in the page language; English keeps it. */
export const localizeDate = (
  locale: Locale | undefined,
  aired: string | null | undefined
): string | null | undefined => {
  if (!isTranslated(locale) || !aired) return aired
  const date = new Date(aired)
  if (Number.isNaN(date.getTime())) return aired
  return date.toLocaleDateString(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(/^\d{4}-/.test(aired) && { timeZone: 'UTC' }),
  })
}
