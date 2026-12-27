/**
 * The dates no source disputes. A premiere and a broadcast are one start, and
 * an outlet that gives two days for one thing disputes itself.
 *
 * @module domains/news/utils/story-input/agreed-dates
 */
import { fold } from './clashes'
import { overlaps, writtenDate } from './dates'
import type { Clash, Read } from './resolver'
import { DATE_ROLES, type DatedFact, type DateRole } from './types'

const groupOf = (role: DateRole): DateRole =>
  role === 'broadcast' ? 'premiere' : role
/** Several events may have their own day. */
const ONCE = new Set<DateRole>([
  'premiere',
  'film',
  'stream',
  'release',
  'announcement',
])

/** `April 2 vs April 9` of one outlet about one subject. */
const ownClash = (
  source: string,
  dates: DatedFact[],
  group: DateRole
): string | null => {
  const of = dates.filter((d) => groupOf(d.role) === group)
  for (const [index, a] of of.entries()) {
    const other = of
      .slice(index + 1)
      .find(
        (b) =>
          fold(a.subject) === fold(b.subject) && !overlaps(a.value, b.value)
      )
    if (other) {
      return (
        `${source} gives two dates: ${writtenDate(a.value)} vs ` +
        `${writtenDate(other.value)} (${a.subject})`
      )
    }
  }
  return null
}

/** Whatever the page, one outlet speaks with one voice. */
const ownClashes = (reads: Read[], group: DateRole): string[] => {
  if (!ONCE.has(group)) return []
  const sources = [...new Set(reads.map((read) => read.source))]
  return sources.flatMap((source) => {
    const dates = reads
      .filter((read) => read.source === source)
      .flatMap((read) => read.dates)
    return ownClash(source, dates, group) ?? []
  })
}

/** One per role and value: outlets name the same work differently. */
const merged = (dates: DatedFact[], isTimed: boolean): DatedFact[] => {
  const byValue = new Map<string, DatedFact>()
  for (const { time, ...date } of dates) {
    const key = `${date.role}|${date.value}`
    const hour = isTimed ? (time ?? byValue.get(key)?.time) : undefined
    byValue.set(key, { ...date, ...(hour && { time: hour }) })
  }
  return [...byValue.values()]
}

export const datesOf = (
  reads: Read[],
  clash: Clash,
  conflicts: string[]
): DatedFact[] => {
  const all = reads.flatMap((read) => read.dates)
  const groups = [...new Set(DATE_ROLES.map(groupOf))]
  const agreed = groups.flatMap((group) => {
    const inGroup = (date: DatedFact) => groupOf(date.role) === group
    const of = (read: Read) => read.dates.filter(inGroup)
    const label = group === 'premiere' ? 'the date' : `the ${group} date`
    const values = (read: Read) => of(read).map((d) => d.value)
    const own = ownClashes(reads, group)
    conflicts.push(...own)
    const isDisputed = clash(label, values, overlaps, writtenDate)
    if (isDisputed || own.length) return []
    const times = (read: Read) => of(read).map((d) => d.time)
    const isTimed = !clash(`${label}'s hour`, times)
    return merged(all.filter(inGroup), isTimed)
  })
  return agreed.slice(0, 6)
}
