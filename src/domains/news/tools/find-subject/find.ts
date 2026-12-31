/**
 * The one lookup of a name, with the second fact a model can give.
 *
 * @module domains/news/tools/find-subject/find
 */
import {
  type CharacterMatch,
  findSubject as lookUp,
  type SubjectMatch,
} from '@news/services/subject-lookup'
import { written } from '@news/tools/shared'
import type { FindSubjectInput, FoundSubject } from './types'

const MAX_FOUND = 3
const YEAR = /\b(?:19|20)\d{2}\b/

const DIED = /^died\W+(\d{4}-\d{2}-\d{2})$/i
const AGE = /^age\W+(\d{1,3})$/i

const queryOf = ({ name, hints = [] }: FindSubjectInput) => {
  const read = (rule: RegExp) =>
    hints.flatMap((hint) => rule.exec(hint)?.[1] ?? [])[0]
  const age = read(AGE)
  return {
    name,
    hints: {
      died: read(DIED),
      age: age ? Number(age) : undefined,
      knownFor: hints.filter((hint) => !YEAR.test(hint) && !AGE.test(hint)),
    },
  }
}

/** A year or birth date that the only match of a name has. */
const backed = (
  found: (SubjectMatch | CharacterMatch)[],
  hints: string[]
): FoundSubject[] => {
  const years = new Set(hints.flatMap((hint) => YEAR.exec(hint)?.[0] ?? []))
  const same = found.filter(({ year }) => years.has(String(year)))
  return found.map((one) => ({
    ...one,
    name: written(one.name),
    match: same.length === 1 && same[0] === one ? 'sure' : one.match,
  }))
}

/** "MoonFox" is "Moon Fox" in the catalog, or the other way round. */
const retried = async <T>(
  name: string,
  look: (name: string) => Promise<T[]>
) => {
  const found = await look(name)
  const split = name.replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2')
  return found.length || split === name ? found : look(split)
}

/**
 * @returns At most 3 entries of the whole name, the sure ones first
 * @example
 * ```typescript
 * await findSubject({ name: 'Hideshi Hino', hints: ['born 1946'] })
 * ```
 */
export const findSubject = async (
  input: FindSubjectInput
): Promise<FoundSubject[]> => {
  const { kind, hints = [] } = input
  const query = queryOf(input)
  const others = () =>
    retried<SubjectMatch>(query.name, (name) =>
      lookUp({ ...query, name, kind: kind === 'character' ? undefined : kind })
    )
  const characters = () =>
    retried<CharacterMatch>(query.name, (name) =>
      lookUp({ ...query, name, kind: 'character' })
    )
  // Without a kind the lookup gives people and works only.
  const found = await Promise.all([
    kind === 'character' ? [] : others(),
    !kind || kind === 'character' ? characters() : [],
  ])
  return backed(found.flat(), hints)
    .sort((a, b) => Number(b.match === 'sure') - Number(a.match === 'sure'))
    .slice(0, MAX_FOUND)
}
