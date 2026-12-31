/**
 * Lines and accessible name of one year sleeve.
 *
 * @module domains/music/components/music-landing/helpers
 */
import type { ThemeYear } from '@music/types'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import { groupNumber } from '@shared/i18n/format/number'

/** What a sleeve writes; lines without data are absent. */
export interface SleeveView {
  /** Accessible name of the sleeve's link. */
  label: string
  /** `610 themes`. */
  count: string
  title?: string
  artists?: string
  anime?: string
}

/** @returns The text of one year's sleeve. */
export const describeSleeve = (
  { year, total, lead }: ThemeYear,
  locale?: Locale
): SleeveView => {
  const t = translator(locale)
  const count =
    total === 1
      ? t('1 theme')
      : t('{count} themes', { count: groupNumber(locale, total) })
  const label = `${year}, ${count}`
  if (!lead) return { label, count }

  const anime = lead.anime?.title
  return {
    label: t('{label}, best-known opening: {opening}', {
      label,
      opening: [lead.title, anime].filter(Boolean).join(', '),
    }),
    count,
    title: lead.title,
    artists: lead.artists.map(({ name }) => name).join(', ') || undefined,
    anime,
  }
}
