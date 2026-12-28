/**
 * Rows of the fact tables of a character.
 *
 * @module domains/people/components/character-details/fact-rows
 */
import type { CharacterProfile } from '@people/types'
import type { AboutFact } from '@people/utils/about-facts'
import { listValue } from '@people/utils/entity-facts'
import {
  factLimit,
  localizeFactWords,
  sentenceCase,
} from '@people/utils/fact-values'
import type { Locale } from '@shared/i18n/locales'

/** Label, fact kind and the biography labels the fact replaces. */
const FACT_ROWS = [
  ['Species', 'species', ['race']],
  ['Occupation', 'occupation', []],
  ['Affiliation', 'affiliation', ['affiliations']],
  ['Likes', 'like', []],
  ['Dislikes', 'dislike', []],
  ['Hobbies', 'hobby', ['hobby']],
  ['Creator', 'creator', []],
  ['First appearance', 'first_appearance', ['debut appearance']],
  ['Also known as', 'alias', []],
] as const

/** Kinds of common words; the others hold names. */
const WORD_KINDS = new Set<string>([
  'species',
  'occupation',
  'like',
  'dislike',
  'hobby',
])

type Row = AboutFact & { over: readonly string[] }

/** Hair and eye color, then the facts; only the known ones. */
export const getCharacterFactRows = (
  { hairColor, eyeColor, facts }: CharacterProfile,
  locale?: Locale
): Row[] => {
  const color = (value: string | null | undefined) =>
    localizeFactWords(locale, [sentenceCase(value ?? '')])?.[0] ?? ''
  return [
    {
      label: 'Hair color',
      value: color(hairColor),
      over: ['hair', 'hair color'],
    },
    {
      label: 'Eye color',
      value: color(eyeColor),
      over: ['eyes', 'eye color'],
    },
    ...FACT_ROWS.map(([label, kind, over]) => ({
      label,
      value: listValue(
        WORD_KINDS.has(kind)
          ? localizeFactWords(locale, facts[kind])
          : facts[kind],
        factLimit(kind),
        locale
      ),
      over,
    })),
  ].filter(({ value }) => value !== '')
}
