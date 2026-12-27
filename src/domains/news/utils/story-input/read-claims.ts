/**
 * The values of a signal, each of the expected shape or left out.
 *
 * @module domains/news/utils/story-input/read-claims
 */
import { DATE_VALUE } from './dates'
import { plainLine } from './plain'
import {
  type ClaimValue,
  DATE_ROLES,
  type DatedFact,
  type DateRole,
  type Song,
} from './types'

const TRAILER = /^https:\/\/www\.youtube\.com\/watch\?v=([\w-]{11})$/
/** `Role: Name`, both short, the name starting in upper case. */
const CREDIT = /^[\p{Lu}][^:.!?"]{0,39}: \p{Lu}[^:!?"]{0,39}$/u
/** A cast name of a headline. */
const NAME = /^\p{Lu}[\p{L}'’. -]{1,39}$/u
/** A proper name: no address and no handle. */
const UNSAFE = /[<>@]|https?:|www\./i
const TIME =
  /^\d{1,2}(:\d\d)?( ?[ap]\.?m\.)? (JST|EST|EDT|PST|PDT|GMT|UTC|CET)$/
const REGION =
  /^(worldwide|globally|outside(?: of)? Japan|in (Japan|North America|Southeast Asia|Latin America|Asia))?$/i

/** Values with markup are dropped, not repaired: no fact holds any. */
export const strings = (value: unknown, limit: number): string[] =>
  Array.isArray(value)
    ? value
        .filter(
          (item): item is string =>
            typeof item === 'string' && !/[<>]/.test(item)
        )
        .map((item) => plainLine(item))
        .filter((item) => item.length > 0)
        .slice(0, limit)
    : []

export const name = (value: unknown, max: number): string | null => {
  if (typeof value !== 'string' || UNSAFE.test(value)) return null
  const line = plainLine(value, max + 1)
  return line.length > 0 && line.length <= max ? line : null
}

const datedFact = (item: string): DatedFact[] => {
  const [role, value = '', subject = '', time = ''] = item.split('|')
  const about = name(subject, 140)
  return DATE_ROLES.includes(role as DateRole) &&
    DATE_VALUE.test(value) &&
    about
    ? [
        {
          role: role as DateRole,
          value,
          subject: about,
          ...(TIME.test(time) && { time }),
        },
      ]
    : []
}

const songFact = (item: string): Song[] => {
  const [who = '', what = '', kind = ''] = item.split('|')
  const artist = name(who, 60) ?? ''
  const song = name(what, 60) ?? ''
  const slot = /^(opening|ending|insert)$/.test(kind) ? kind : ''
  return artist || song ? [{ artist, song, slot }] : []
}

const streamed = (item: string) => {
  const [who = '', region = ''] = item.split('|')
  const service = name(who, 30)
  return service && REGION.test(region) ? [{ service, region }] : []
}

/** Facts of one label. */
export const claimsIn = (raw: Record<string, unknown>): ClaimValue[] => {
  const credits = (kind: 'cast' | 'staff', isCast = false) =>
    strings(raw[kind], 30)
      .filter((item) => CREDIT.test(item) || (isCast && NAME.test(item)))
      .map((text) => ({ kind, text }))
  const studio = strings([raw.studio].flat(), 2).flatMap(
    (item) => name(item, 40) ?? []
  )
  const trailer = strings([raw.trailerUrl].flat(), 2).flatMap(
    (item) => TRAILER.exec(item)?.[1] ?? []
  )
  return [
    ...strings(raw.dated, 8)
      .flatMap(datedFact)
      .map((date) => ({ kind: 'date' as const, date })),
    ...strings(raw.songs, 4)
      .flatMap(songFact)
      .map((song) => ({ kind: 'song' as const, song })),
    ...credits('cast', true),
    ...credits('staff'),
    ...studio.map((text) => ({ kind: 'studio' as const, text })),
    ...strings(raw.streaming, 4)
      .flatMap(streamed)
      .map((stream) => ({ kind: 'stream' as const, ...stream })),
    ...trailer.map((text) => ({ kind: 'trailer' as const, text })),
  ]
}
