/**
 * @module domains/anime/components/anime-episodes/date
 */
import type { Locale } from '@shared/i18n/locales'

/** Redraws the source air date in the page language; English keeps it. */
export const localizeDate = (
  locale: Locale | undefined,
  aired: string | null | undefined
): string | null | undefined => {
  if (locale !== 'es-419' || !aired) return aired
  const date = new Date(aired)
  if (Number.isNaN(date.getTime())) return aired
  return date.toLocaleDateString('es-419', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(/^\d{4}-/.test(aired) && { timeZone: 'UTC' }),
  })
}
