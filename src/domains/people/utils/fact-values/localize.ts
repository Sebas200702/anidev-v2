/**
 * Closed fact values (occupations, instruments, genres, colors) as drawn.
 *
 * @module domains/people/utils/fact-values/localize
 * @remarks A value without an entry shows as stored.
 */
import type { Locale } from '@shared/i18n/locales'
import { translator } from '@shared/i18n/translate'
import FACTS_ALL_ES from './facts.es.json'
import FACTS_ALL_FR from './facts.fr.json'
import FACTS_ALL_DE from './facts.de.json'
import FACTS_ALL_ID from './facts.id.json'
import FACTS_ALL_IT from './facts.it.json'
import FACTS_ALL_JA from './facts.ja.json'
import FACTS_ALL_PT from './facts.pt.json'

const ALL_WORDS: Partial<Record<Locale, Record<string, string>>> = {
  'es-419': FACTS_ALL_ES,
  'pt-BR': FACTS_ALL_PT,
  fr: FACTS_ALL_FR,
  id: FACTS_ALL_ID,
  de: FACTS_ALL_DE,
  it: FACTS_ALL_IT,
  ja: FACTS_ALL_JA,
}

/** Never pass names: only kinds that hold common words. */
export const localizeFactWords = (
  locale: Locale | undefined,
  values: string[] | undefined
): string[] | undefined => {
  const t = translator(locale)
  const all = ALL_WORDS[locale ?? 'en']
  return values?.map((value) => {
    const own = t(value)
    return own === value ? (all?.[value.toLowerCase()] ?? value) : own
  })
}
