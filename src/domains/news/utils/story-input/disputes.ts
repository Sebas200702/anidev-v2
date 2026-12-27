/**
 * Which facts outlets dispute, and the line that shows both values.
 *
 * @module domains/news/utils/story-input/disputes
 */
import { creditKey, roleGroup } from './keys'
import { disagreements, fold, sameName } from './clashes'
import { overlaps, writtenDate } from './dates'
import type { Read } from './signal-facts'
import type { ClaimValue, DateRole } from './types'

/** Several events may have their own day. */
const ONCE: DateRole[] = [
  'premiere',
  'film',
  'stream',
  'release',
  'announcement',
]

/** What two outlets could dispute: its name, and the value each gives. */
export const slotOf = (
  claim: ClaimValue
): [label: string, value: string] | null => {
  if (claim.kind === 'song') {
    const { slot, song } = claim.song
    return slot && song ? [`the ${slot} song`, song] : null
  }
  if (claim.kind === 'stream') {
    return [`where ${claim.service} streams`, claim.region]
  }
  if (claim.kind === 'date') {
    const role = roleGroup(claim.date.role)
    const label = role === 'premiere' ? 'the date' : `the ${role} date`
    return [label, claim.date.value]
  }
  if (claim.kind === 'studio' || claim.kind === 'trailer') {
    return [`the ${claim.kind}`, claim.text]
  }
  const [role, name] = claim.text.split(': ')
  return name ? [`${claim.kind} "${fold(role)}"`, claim.text] : null
}

const agreeing = ({ kind }: ClaimValue) => {
  if (kind === 'date') return overlaps
  if (kind === 'trailer') return (a: string, b: string) => a === b
  if (kind === 'song' || kind === 'studio') return sameName
  return kind === 'stream'
    ? undefined
    : (a: string, b: string) => creditKey(a) === creditKey(b)
}

/** `A gives two dates`: an outlet that disputes itself. */
const ownClash = (label: string, source: string, claims: ClaimValue[]) => {
  const dates = claims.flatMap((c) => (c.kind === 'date' ? [c.date] : []))
  for (const [index, a] of dates.entries()) {
    const other = dates
      .slice(index + 1)
      .find(
        (b) =>
          ONCE.includes(roleGroup(a.role)) &&
          fold(a.subject) === fold(b.subject) &&
          !overlaps(a.value, b.value)
      )
    if (other) {
      return [
        `${source} gives two dates for ${label}: ${writtenDate(a.value)} vs ` +
          `${writtenDate(other.value)} (${a.subject})`,
      ]
    }
  }
  return []
}

/** Lines about what is disputed, and the slots they speak of. */
export const disputesOf = (reads: Read[]) => {
  const slots = new Map<string, ClaimValue>()
  for (const claim of reads.flatMap((read) => read.claims)) {
    const label = slotOf(claim)?.[0]
    if (label && !slots.has(label)) slots.set(label, claim)
  }
  // Whatever the page, one outlet speaks with one voice.
  const sources = [...new Set(reads.map((read) => read.source))]
  return [...slots].flatMap(([label, sample]) => {
    const of = sources.map((source) => ({
      source,
      claims: reads
        .filter((read) => read.source === source)
        .flatMap((read) => read.claims)
        .filter((claim) => slotOf(claim)?.[0] === label),
    }))
    const values = of.map(({ source, claims }) => ({
      source,
      value: claims.flatMap((claim) => slotOf(claim)?.[1] || []),
    }))
    const show = sample.kind === 'date' ? writtenDate : undefined
    const hours = of.map(({ source, claims }) => ({
      source,
      value: claims.flatMap((c) => (c.kind === 'date' && c.date.time) || []),
    }))
    const lines = [
      ...disagreements(label, values, agreeing(sample), show),
      ...of.flatMap((one) => ownClash(label, one.source, one.claims)),
      ...disagreements(`${label}'s hour`, hours),
    ]
    return lines.length ? [{ label, lines }] : []
  })
}
