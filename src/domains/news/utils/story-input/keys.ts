/**
 * When two facts are the same one, however an outlet writes it.
 *
 * @module domains/news/utils/story-input/keys
 */
import { fold, nameKey } from './clashes'
import type { ClaimValue, DateRole } from './types'

/** A premiere and a broadcast are one start. */
export const roleGroup = (role: DateRole): DateRole =>
  role === 'broadcast' ? 'premiere' : role

export const creditKey = (text: string) =>
  text.split(': ').map(nameKey).join(': ')

export const keyOf = (claim: ClaimValue): string => {
  if (claim.kind === 'song') {
    const { artist, song, slot } = claim.song
    return `song|${fold(song)}|${nameKey(artist)}|${slot}`
  }
  if (claim.kind === 'stream') return `stream|${claim.service}`
  if (claim.kind === 'date') {
    return `date|${roleGroup(claim.date.role)}|${claim.date.value}`
  }
  if (claim.kind === 'trailer') return `trailer|${claim.text}`
  return `${claim.kind}|${creditKey(claim.text)}`
}
