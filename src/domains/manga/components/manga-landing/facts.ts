/**
 * Short facts of the works of the landing.
 *
 * @module domains/manga/components/manga-landing/facts
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import type { RankedManga, ReadableManga } from '@manga/types'
import { LANGUAGE_CHIPS, MANGA_FORMATS } from './constants'

const formatOf = (type: string): string => MANGA_FORMATS[type]?.label ?? type

/** `MANGA · 2004 · 96 CH · 24 VOL`, skipping what is unknown. */
export const shelfFacts = (work: RankedManga, locale?: Locale): string => {
  const t = translator(locale)
  return [
    t(formatOf(work.type)),
    work.year,
    work.chapters ? t('{count} CH', { count: work.chapters }) : null,
    work.volumes ? t('{count} VOL', { count: work.volumes }) : null,
  ]
    .filter(Boolean)
    .join(' · ')
}

const sizeOf = (
  { volumes, chapters, year }: RankedManga,
  t: ReturnType<typeof translator>
) => {
  if (volumes) return t('{count} volumes', { count: volumes })
  return chapters ? t('{count} chapters', { count: chapters }) : year
}

/** `Manga · 24 volumes`, else chapters, else the year. */
export const rankFacts = (work: RankedManga, locale?: Locale): string => {
  const t = translator(locale)
  return [t(formatOf(work.type)), sizeOf(work, t)].filter(Boolean).join(' · ')
}

/** `419 chapters · en es pt-BR es-419 +15`. */
export const readFacts = (
  { chapters, languages }: ReadableManga,
  locale?: Locale
): string => {
  const t = translator(locale)
  const rest = languages.length - LANGUAGE_CHIPS
  const listed = languages.slice(0, LANGUAGE_CHIPS)
  if (rest > 0) listed.push(`+${rest}`)
  const noun = chapters === 1 ? t('chapter') : t('chapters')
  const count = `${chapters.toLocaleString(locale ?? 'en')} ${noun}`
  return [count, listed.join(' ')].filter(Boolean).join(' · ')
}
