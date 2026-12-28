/**
 * The drawn value of a character fact: closed values and dates only, the rest
 * of a biography stays as written.
 *
 * @module domains/people/components/character-details/drawn-fact
 */
import type { AboutFact } from '@people/utils/about-facts'
import { localizeDateText } from '@people/utils/partial-date'
import { catalogDictionary, catalogLabel } from '@shared/i18n/catalog'
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'

const MORE = / \+(\d+) more$/
/** Rows that list common words; other biography rows stay as written. */
const WORD_LABELS = new Set([
  'Occupation',
  'Species',
  'Hair color',
  'Eye color',
])

export const drawnFact = (
  { label, value }: AboutFact,
  locale: Locale | undefined
): string => {
  if (label === 'Gender') {
    return catalogLabel(catalogDictionary(locale), value)
  }
  if (label === 'Birthday') return localizeDateText(locale, value)
  const t = translator(locale)
  const listed = WORD_LABELS.has(label)
    ? value
        .replace(MORE, '')
        .split(', ')
        .map((word) => t(word))
        .join(', ') + (MORE.exec(value)?.[0] ?? '')
    : value
  return listed.replace(
    MORE,
    (_, count: string) => ` ${t('+{count} more', { count })}`
  )
}
