/**
 * @module domains/news/utils/story-input/claim-text
 */
import { writtenDate } from './dates'
import type { Claim, DatedFact, DateRole, Song } from './types'

const ROLE_LABELS: Record<DateRole, string> = {
  premiere: 'Premiere date',
  broadcast: 'Broadcast start date',
  film: 'Film release date',
  stream: 'Streaming start date',
  event: 'Date of an event, not of a season or premiere',
  release: 'Book or disc release date',
  announcement: 'Date of the announcement',
}

const songText = ({ artist, song, slot }: Song) =>
  `${slot || 'theme'} song${song ? ` "${song}"` : ''}${artist ? ` by ${artist}` : ''}`

const dateText = ({ role, value, subject, time }: DatedFact) => {
  const when = [writtenDate(value), time].filter(Boolean).join(', ')
  return `${ROLE_LABELS[role]} (${subject}): ${when.replace(/\.$/, '')}`
}

const castText = (text: string) => {
  const [character, actor] = text.split(': ')
  return actor ? `${actor} as ${character}` : character
}

/** One fact in a few words, for the writer and for an editor. */
export const claimText = (claim: Claim): string => {
  if (claim.kind === 'song') return songText(claim.song)
  if (claim.kind === 'date') return dateText(claim.date)
  if (claim.kind === 'stream') {
    return `streaming on ${claim.service}${claim.region ? ` (${claim.region})` : ''}`
  }
  if (claim.kind === 'cast') return `cast: ${castText(claim.text)}`
  if (claim.kind === 'trailer') return 'a trailer video'
  return claim.kind === 'studio'
    ? `studio: ${claim.text}`
    : `staff: ${claim.text}`
}
