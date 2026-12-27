/**
 * Merges the facts of several signals and names where sources disagree.
 *
 * @module domains/news/utils/story-input/merge
 */
import { fold, sameName } from './clashes'
import { type Clash, type Read, resolver, unique } from './resolver'
import { songsOf, streamingOf } from './media'
import { overlaps, writtenDate } from './dates'
import { readSignalFacts } from './signal-facts'
import {
  type DatedFact,
  NEWS_EVENTS,
  type ReportedFacts,
  type StorySignal,
} from './types'

const first = <T>(values: (T | null)[]): T | null =>
  values.find((value) => value !== null) ?? null

const datesOf = (reads: Read[], clash: Clash): DatedFact[] => {
  const all = reads.flatMap((read) => read.dates)
  const roles = [...new Set(all.map((date) => date.role))]
  const agreed = roles.flatMap((role) => {
    const of = (read: Read) => read.dates.filter((d) => d.role === role)
    const label = role === 'premiere' ? 'the date' : `the ${role} date`
    const values = (read: Read) => of(read).map((d) => d.value)
    if (clash(label, values, overlaps, writtenDate)) return []
    const times = (read: Read) => of(read).map((d) => d.time)
    const isTimed = !clash(`${label}'s hour`, times)
    // One per role and value: outlets name the same work differently.
    const byValue = new Map<string, DatedFact>()
    for (const { time, ...date } of all.filter((d) => d.role === role)) {
      const known = byValue.get(date.value)?.time
      const hour = isTimed ? (time ?? known) : undefined
      byValue.set(date.value, { ...date, ...(hour && { time: hour }) })
    }
    return [...byValue.values()]
  })
  return agreed.slice(0, 6)
}

/** Credits of one role that two sources fill differently leave. */
const creditsOf = (reads: Read[], kind: 'cast' | 'staff', clash: Clash) => {
  const roleOf = (credit: string) => fold(credit.split(': ')[0])
  const all = unique(reads.flatMap((read) => read[kind]))
  const disputed = unique(all.map(roleOf)).filter((role) =>
    clash(`${kind} "${role}"`, (read) =>
      read[kind].filter((c) => c.includes(': ') && roleOf(c) === role)
    )
  )
  return all.filter((credit) => !disputed.includes(roleOf(credit)))
}

export const mergeFacts = (signals: StorySignal[]): ReportedFacts => {
  const reads = signals.map((signal) => ({
    ...readSignalFacts(signal.facts),
    source: signal.sourceName,
  }))
  const { conflicts, clash } = resolver(reads)
  /** The first value, or none when the sources disagree. */
  const one = (
    label: string,
    pick: (read: Read) => string | null,
    agree?: (a: string, b: string) => boolean
  ) => (clash(label, (r) => [pick(r)], agree) ? null : first(reads.map(pick)))
  return {
    events: NEWS_EVENTS.filter((event) =>
      reads.some((read) => read.events.includes(event))
    ),
    work: first(reads.map((read) => read.work)),
    dates: datesOf(reads, clash),
    season: one('the season', (read) => read.season),
    eventName: one('the new title', (read) => read.eventName),
    announcedBy: first(reads.map((read) => read.announcedBy)),
    part: one('the part', (read) => read.part),
    nativeTitle: one('the native title', (read) => read.nativeTitle),
    studio: one('the studio', (read) => read.studio, sameName),
    licensor: one('the publisher', (read) => read.licensor, sameName),
    streaming: streamingOf(reads, clash),
    songs: songsOf(reads, clash),
    hasUnnamedSongs: reads.every(
      (read) => read.hasUnnamedSongs || !read.events.includes('music')
    ),
    cast: creditsOf(reads, 'cast', clash).slice(0, 12),
    staff: creditsOf(reads, 'staff', clash).slice(0, 8),
    titles: unique(reads.flatMap((read) => read.titles)).slice(0, 4),
    trailerId: one(
      'the trailer',
      (r) => r.trailerId,
      (a, b) => a === b
    ),
    conflicts,
  }
}
