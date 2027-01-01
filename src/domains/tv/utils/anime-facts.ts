/**
 * The line of facts under a title on TV.
 *
 * @module domains/tv/utils/anime-facts
 */
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import { localizeValue } from '@shared/i18n/format'
import { localizeNumber } from '@shared/i18n/format/number'
import type { Locale } from '@shared/i18n/locales'

interface Facts {
  score?: number | null
  year?: number | null
  genres?: readonly string[]
  status?: string | null
}

/** Genres printed: more would not fit in one line. */
const GENRE_LIMIT = 3

/**
 * @example
 * getAnimeFacts({ score: 9.1, year: 2023, genres: ['Drama'] }, 'es')
 * // ['★ 9,1', '2023', 'Drama']
 */
export const getAnimeFacts = (facts: Facts, locale?: Locale): string[] => {
  const dictionary = catalogDictionary(locale)
  return [
    facts.score ? `★ ${localizeNumber(locale, String(facts.score))}` : '',
    facts.year ? String(facts.year) : '',
    facts.status ? localizeValue(locale, facts.status) : '',
    ...(facts.genres ?? [])
      .slice(0, GENRE_LIMIT)
      .map((genre) => catalogLabel(dictionary, genre)),
  ].filter(Boolean)
}
