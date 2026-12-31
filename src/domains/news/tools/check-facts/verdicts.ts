/**
 * One claim against one entry. Pure.
 *
 * `confirmed` takes a whole value. `contradicted` is only said of what no news
 * changes: a birth or death date, the author of a printed work, and original
 * against adapted. A cast, a staff, a date or a count the catalog lacks may
 * simply be newer than the catalog, so it is `unknown`.
 *
 * @module domains/news/tools/check-facts/verdicts
 */
import { titleKey } from '@news/utils/story-candidates'
import { nameKey } from '@news/utils/story-input/clashes'
import { DATE_VALUE, overlaps, saysAsMuch } from '@news/utils/story-input/dates'
import { written } from '@news/tools/shared'
import type { EntryFacts, Fact, Verdict } from './types'

const UNKNOWN: Verdict = { verdict: 'unknown', catalog: null }
const CONFIRMED: Verdict = { verdict: 'confirmed', catalog: null }
const confirmedIf = (is: boolean) => (is ? CONFIRMED : UNKNOWN)
const contradicted = (catalog: string): Verdict => ({
  verdict: 'contradicted',
  catalog,
})

const isAmong = (value: string, names: string[] = [], key = nameKey) =>
  names.some((name) => key(name) === key(value))

/** A birth or a death: it happened once. */
const fixedDay = (catalog: string | null, value: string): Verdict => {
  if (!catalog || !DATE_VALUE.test(value)) return UNKNOWN
  if (!overlaps(catalog, value)) return contradicted(catalog)
  return confirmedIf(saysAsMuch(catalog, value))
}

/** A pen name or another spelling shares a word; a stranger none. */
const author = (facts: EntryFacts, value: string): Verdict => {
  const authors = facts.names.author ?? []
  if (isAmong(value, authors)) return CONFIRMED
  const words = nameKey(value).split(' ')
  const theirs = new Set(authors.flatMap((a) => nameKey(a).split(' ')))
  const isStranger = words.length > 1 && !words.some((w) => theirs.has(w))
  return facts.type === 'manga' && theirs.size && isStranger
    ? contradicted(authors.slice(0, 3).map(written).join(', '))
    : UNKNOWN
}

const source = (facts: EntryFacts, value: string): Verdict => {
  const [held] = facts.names.source ?? []
  if (!held) return UNKNOWN
  if (titleKey(held) === titleKey(value)) return CONFIRMED
  const isOriginal = (text: string) => /^original$/i.test(text.trim())
  const isAdapted = (text: string) =>
    /\b(?:manga|novel|game)\b/i.test(text.trim())
  return (isOriginal(held) && isAdapted(value)) ||
    (isAdapted(held) && isOriginal(value))
    ? contradicted(held)
    : UNKNOWN
}

/** `Character: Actor` for a work; the other one alone for a person or role. */
const voice = ({ voices }: EntryFacts, value: string): Verdict => {
  const [first = '', second] = value.split(': ')
  const [character, actor] = second ? [first, second] : [null, first]
  const roles = character
    ? voices.filter((v) => nameKey(v.character) === nameKey(character))
    : voices
  // Several voices for one character: which one is meant cannot be told.
  return confirmedIf(
    roles.some((v) => v.actors.length === 1 && isAmong(actor, v.actors))
  )
}

export const judgeFact = (
  facts: EntryFacts,
  { relation, value }: Fact
): Verdict => {
  if (relation === 'born') return fixedDay(facts.born, value)
  if (relation === 'died') return fixedDay(facts.died, value)
  if (relation === 'author') return author(facts, value)
  if (relation === 'source') return source(facts, value)
  if (relation === 'voice') return voice(facts, value)
  if (relation === 'premiere') {
    const { premiere } = facts
    const isDate = DATE_VALUE.test(value)
    return confirmedIf(!!premiere && isDate && saysAsMuch(premiere, value))
  }
  if (relation === 'episodes') {
    const { episodes, isAired } = facts
    return confirmedIf(isAired && String(episodes) === value.trim())
  }
  if (relation === 'season') return confirmedIf(facts.season === value.trim())
  if (relation === 'worked_on') {
    return confirmedIf(isAmong(value, facts.works, titleKey))
  }
  const key =
    relation === 'studio' || relation === 'magazine' ? titleKey : nameKey
  return confirmedIf(isAmong(value, facts.names[relation], key))
}
