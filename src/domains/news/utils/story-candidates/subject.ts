/**
 * What a story is about, to look it up in the catalog, and what backs a
 * person found by their name. Pure.
 *
 * @module domains/news/utils/story-candidates/subject
 */
import { mergeFacts, type StorySignal } from '@news/utils/story-input'
import { fold, nameKey } from '@news/utils/story-input/clashes'
import type { NewsStoryType } from '@news/types'

export type Subject =
  | { kind: 'work'; names: string[] }
  | {
      kind: 'person'
      names: string[]
      died: string | null
      age: number | null
      knownFor: string[]
    }

type Person = Extract<Subject, { kind: 'person' }>

/** A title as written, whatever its marks, punctuation and long vowels. */
export const titleKey = (title: string) =>
  (fold(title).match(/[\p{L}\p{N}]+/gu) ?? [])
    .map((word) => word.replace(/ou|oo/g, 'o').replaceAll('uu', 'u'))
    .join(' ')

/** Facts only a person has. */
const OF_A_PERSON = new Set(['died', 'age', 'knownFor'])

export const catalogSubject = (
  signals: StorySignal[],
  type: NewsStoryType
): Subject | null => {
  const facts = mergeFacts(signals)
  const { work, events, about, deceased = [] } = facts
  const of = (kind: string) =>
    about.filter((fact) => fact.kind === kind).map((fact) => fact.value)
  const isPerson =
    type === 'obituary' ||
    events[0] === 'death' ||
    about.some((fact) => OF_A_PERSON.has(fact.kind)) ||
    (!!work && deceased.some((who) => nameKey(who) === nameKey(work)))
  if (isPerson) {
    const own = work ? [work] : []
    const names = deceased.length ? deceased : own
    const [age] = of('age')
    return names.length
      ? {
          kind: 'person',
          names,
          died: of('died')[0] ?? null,
          age: age ? Number(age) : null,
          knownFor: of('knownFor'),
        }
      : null
  }
  const { nativeTitle, aliases = [] } = facts
  const names = [work, nativeTitle, ...aliases].flatMap((name) =>
    name ? [name] : []
  )
  return names.length ? { kind: 'work', names } : null
}

/** Whole years from a birth to a day, both `YYYY-MM-DD`. */
const ageAt = (birth: string, day: string) =>
  Number(day.slice(0, 4)) -
  Number(birth.slice(0, 4)) -
  (day.slice(5, 10) < birth.slice(5, 10) ? 1 : 0)

/**
 * A second fact beside the name: the age at death their birth date gives, or
 * a known work among their credits. An age that says otherwise refutes it.
 */
export const isBacked = (
  { died, age, knownFor }: Person,
  found: { birth: string | null; works: string[] }
): boolean => {
  const { birth } = found
  if (age && birth && died?.length === 10) return ageAt(birth, died) === age
  const works = new Set(found.works.map(titleKey))
  return knownFor.some((title) => works.has(titleKey(title)))
}
