/**
 * Rows of the fact tables of a character.
 *
 * @module domains/people/components/character-details/fact-rows
 */
import type { CharacterProfile } from '@people/types'
import type { AboutFact } from '@people/utils/about-facts'
import { listValue } from '@people/utils/entity-facts'
import { factLimit, sentenceCase } from '@people/utils/fact-values'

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

type Row = AboutFact & { over: readonly string[] }

/** Hair and eye color, then the facts; only the known ones. */
export const getCharacterFactRows = ({
  hairColor,
  eyeColor,
  facts,
}: CharacterProfile): Row[] =>
  [
    {
      label: 'Hair color',
      value: sentenceCase(hairColor ?? ''),
      over: ['hair', 'hair color'],
    },
    {
      label: 'Eye color',
      value: sentenceCase(eyeColor ?? ''),
      over: ['eyes', 'eye color'],
    },
    ...FACT_ROWS.map(([label, kind, over]) => ({
      label,
      value: listValue(facts[kind], factLimit(kind)),
      over,
    })),
  ].filter(({ value }) => value !== '')
