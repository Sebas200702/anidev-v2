/**
 * Merges the facts of several signals and names where sources disagree.
 *
 * @module domains/news/utils/story-input/merge
 */
import { overlaps, writtenDate } from './dates'
import { readSignalFacts } from './signal-facts'
import type { ReportedFacts, StorySignal } from './types'

type Read = ReturnType<typeof readSignalFacts> & { source: string }

const same = (text: string) => text.toLowerCase().replace(/\s+/g, ' ')

const unique = (values: string[]) => [
  ...new Map(values.map((value) => [same(value), value])).values(),
]

/** One line per pair of sources whose values have nothing in common. */
const disagreements = (
  label: string,
  reads: Read[],
  valuesOf: (read: Read) => string[],
  agree: (a: string, b: string) => boolean,
  show: (value: string) => string = (value) => value
) =>
  reads.flatMap((a, index) =>
    reads.slice(index + 1).flatMap((b) => {
      const [mine, theirs] = [valuesOf(a), valuesOf(b)]
      const isClash =
        a.source !== b.source &&
        mine.length > 0 &&
        theirs.length > 0 &&
        !mine.some((x) => theirs.some((y) => agree(x, y)))
      return isClash
        ? [
            `Sources disagree on ${label}: ${mine.map(show).join(', ')} ` +
              `(${a.source}) vs ${theirs.map(show).join(', ')} (${b.source})`,
          ]
        : []
    })
  )

/** Values of one role, the part before the colon. */
const namesFor = (role: string, values: string[]) =>
  values.filter((value) => same(value).startsWith(`${role}: `))

const creditClashes = (reads: Read[], kind: 'cast' | 'staff') => {
  const roles = unique(
    reads.flatMap((read) => read[kind].map((c) => same(c.split(': ')[0])))
  )
  return roles.flatMap((role) =>
    disagreements(
      `${kind} "${role}"`,
      reads,
      (read) => namesFor(role, read[kind]),
      (a, b) => same(a) === same(b)
    )
  )
}

export const mergeFacts = (signals: StorySignal[]): ReportedFacts => {
  const reads = signals.map((signal) => ({
    ...readSignalFacts(signal.facts),
    source: signal.sourceName,
  }))
  const trailers = (read: Read) => (read.trailerId ? [read.trailerId] : [])
  return {
    dates: unique(reads.flatMap((read) => read.dates)).slice(0, 6),
    cast: unique(reads.flatMap((read) => read.cast)).slice(0, 12),
    staff: unique(reads.flatMap((read) => read.staff)).slice(0, 8),
    titles: unique(reads.flatMap((read) => read.titles)).slice(0, 4),
    trailerId: reads.find((read) => read.trailerId)?.trailerId ?? null,
    conflicts: [
      ...disagreements(
        'the date',
        reads,
        (read) => read.dates,
        overlaps,
        writtenDate
      ),
      ...creditClashes(reads, 'cast'),
      ...creditClashes(reads, 'staff'),
      ...disagreements('the trailer', reads, trailers, (a, b) => a === b),
    ],
  }
}
