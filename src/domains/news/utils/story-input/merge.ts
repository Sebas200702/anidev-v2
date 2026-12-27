/**
 * Merges the facts of several signals and names where sources disagree.
 *
 * @module domains/news/utils/story-input/merge
 */
import { mergeAbout } from './about'
import { mergeClaims } from './claims'
import { disagreements, fold, sameName } from './clashes'
import { type Read, readSignalFacts } from './signal-facts'
import { NEWS_EVENTS, type ReportedFacts, type StorySignal } from './types'

const unique = (values: string[]) => [
  ...new Map(values.map((value) => [fold(value), value])).values(),
]

const same = (a: string | null, b: string | null) =>
  a === null || b === null ? a === b : fold(a) === fold(b)

export const mergeFacts = (signals: StorySignal[]): ReportedFacts => {
  const reads: Read[] = signals.map((signal) => ({
    ...readSignalFacts(signal.facts),
    source: signal.sourceName,
  }))
  const { claims, conflicts } = mergeClaims(reads)
  const known = mergeAbout(reads)
  conflicts.push(...known.conflicts)
  const first = (pick: (read: Read) => string | null) =>
    reads.map(pick).find((value) => value !== null) ?? null
  /** The first value, or none when the sources disagree. */
  const one = (
    label: string,
    pick: (read: Read) => string | null,
    agree?: (a: string, b: string) => boolean
  ) => {
    const values = reads.map((read) => ({
      source: read.source,
      value: [pick(read)].filter((value) => value !== null),
    }))
    const found = disagreements(label, values, agree)
    conflicts.push(...found)
    return found.length ? null : first(pick)
  }
  const events = NEWS_EVENTS.filter((event) =>
    reads.some((read) => read.events.includes(event))
  )
  const told = {
    season: one('the season', (read) => read.season),
    relation: one('what it is to the work', (read) => read.relation),
    part: one('the part', (read) => read.part),
    eventName: one('the new title', (read) => read.eventName),
    licensor: one('the publisher', (read) => read.licensor, sameName),
  }
  const keys = Object.keys(told) as (keyof typeof told)[]
  const agreed = reads.filter(
    (read) =>
      read.isLabelled &&
      read.events.includes(events[0]) &&
      keys.every((key) => same(read[key], told[key]))
  )
  return {
    ...told,
    events,
    work: first((read) => read.work),
    medium: first((read) => read.medium),
    announcedBy: first((read) => read.announcedBy),
    nativeTitle: one('the native title', (read) => read.nativeTitle),
    eventOutlets: unique(agreed.map((read) => read.source)),
    claims,
    about: known.about,
    titles: unique(reads.flatMap((read) => read.titles)).slice(0, 4),
    conflicts,
  }
}
