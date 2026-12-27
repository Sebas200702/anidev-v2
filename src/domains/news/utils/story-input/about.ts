/**
 * What the sources say of the work itself: its author, publisher, length…
 * True of the work, never the news, except how far a series goes.
 *
 * @module domains/news/utils/story-input/about
 */
import { fold } from './clashes'
import { DATE_VALUE } from './dates'
import { name, strings } from './read-claims'
import type { AboutFact, AboutKind } from './types'

const COUNT = /^[1-9]\d{0,3}$/
const NAMES: AboutKind[] = [
  'author',
  'authorOf',
  'illustrator',
  'publisher',
  'imprint',
  'magazine',
  'website',
  'channel',
  'knownFor',
]
const COUNTS: AboutKind[] = ['lastVolume', 'lastChapter', 'episodes', 'age']
const DATES: AboutKind[] = ['started', 'died']
const LIST: AboutKind[] = ['author', 'channel', 'knownFor']

/** `kind|value` entries of the expected shape. */
export const aboutIn = (value: unknown): AboutFact[] =>
  strings(value, 16).flatMap((item) => {
    const at = item.indexOf('|')
    const kind = item.slice(0, at) as AboutKind
    const text = item.slice(at + 1)
    const isValid =
      (NAMES.includes(kind) && name(text, 80) !== null) ||
      (COUNTS.includes(kind) && COUNT.test(text)) ||
      (DATES.includes(kind) && DATE_VALUE.test(text)) ||
      item === 'ends|main story'
    return isValid ? [{ kind, value: text }] : []
  })

/**
 * Each kind from the first source that gives it: names are spelled in many
 * ways. A number two sources give differently is left out and told apart.
 */
export const mergeAbout = (
  reads: { source: string; about: AboutFact[] }[]
): { about: AboutFact[]; conflicts: string[] } => {
  const conflicts: string[] = []
  const kinds = [...new Set(reads.flatMap((r) => r.about.map((a) => a.kind)))]
  const about = kinds.flatMap((kind) => {
    const given = reads.flatMap(({ source, about }) => {
      const found = about.filter((fact) => fact.kind === kind)
      return found.length ? [{ source, found }] : []
    })
    const [first] = given
    const other = given.find(
      ({ found }) => fold(found[0].value) !== fold(first.found[0].value)
    )
    if (other && !NAMES.includes(kind)) {
      conflicts.push(
        `Sources disagree on ${kind}: ${first.found[0].value} (${first.source})` +
          ` vs ${other.found[0].value} (${other.source})`
      )
      return []
    }
    return LIST.includes(kind) ? first.found.slice(0, 5) : [first.found[0]]
  })
  return { about, conflicts }
}

export const aboutValue = (about: AboutFact[], kind: AboutKind) =>
  about.find((fact) => fact.kind === kind)?.value
