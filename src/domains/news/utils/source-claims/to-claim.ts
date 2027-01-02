/**
 * A verified claim in the shape the rest of the section knows.
 *
 * @module domains/news/utils/source-claims/to-claim
 */
import type { ClaimKind, QuotedClaim } from '@ai/agents'
import type { ClaimValue, DateRole, NewsEvent } from '@news/utils/story-input'
import { namedAbout } from './about'

const DATE_ROLE: Partial<Record<ClaimKind, DateRole>> = {
  premiere: 'premiere',
  streaming_start: 'stream',
  release: 'release',
  event: 'event',
  announced_on: 'announcement',
}
/** The event a story is about when this kind is its main claim. */
export const EVENT_OF: Partial<Record<ClaimKind, NewsEvent>> = {
  'new-season': 'new-season',
  'new-anime': 'new-anime',
  film: 'film',
  'new-episode': 'new-episode',
  'new-manga': 'new-manga',
  ending: 'ending',
  delay: 'delay',
  trailer: 'trailer',
  license: 'license',
  death: 'death',
  title: 'new-title',
  premiere: 'premiere',
  streaming_start: 'stream',
  streaming: 'stream',
  cast: 'cast',
  staff: 'staff',
  studio: 'staff',
  opening_song: 'music',
  ending_song: 'music',
  insert_song: 'music',
  theme_song: 'music',
}

const capital = (text: string) => `${text[0].toUpperCase()}${text.slice(1)}`
/** `Role: Name`, the form `claimText` reads. */
const credit = (role: string | undefined, name: string) =>
  role ? `${capital(role.replaceAll(':', ''))}: ${name}` : name

/** @returns `null` for the event itself, which is no value */
export const toClaimValue = (
  { kind, value, extras }: QuotedClaim,
  work: string | null
): ClaimValue | null => {
  const role = DATE_ROLE[kind]
  if (role) {
    const subject = namedAbout(extras.about) || (work ?? '')
    return subject ? { kind: 'date', date: { role, value, subject } } : null
  }
  if (kind === 'cast' || kind === 'staff') {
    return { kind, text: credit(extras.role, value) }
  }
  if (kind === 'studio') return { kind, text: value }
  if (kind === 'streaming') {
    return { kind: 'stream', service: value, region: extras.region ?? '' }
  }
  if (!kind.endsWith('_song')) return null
  const slot = kind === 'theme_song' ? '' : kind.replace('_song', '')
  const song = { song: value, artist: extras.artist ?? '', slot }
  return { kind: 'song', song }
}
