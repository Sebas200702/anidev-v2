/**
 * No key fact, no article: the event must be read, and with what makes it news.
 *
 * @module domains/news/utils/story-input/key-fact
 */
import type { ReportedFacts } from './types'

const STARTS = new Set(['premiere', 'broadcast', 'film', 'stream'])

export const hasKeyFact = (facts: ReportedFacts): boolean => {
  const { events, work, eventName, cast, staff, dates } = facts
  const [news] = events
  if (!news || !work) return false
  if (news === 'music') {
    return facts.songs.length > 0 || facts.hasUnnamedSongs
  }
  if (news === 'new-title') return eventName !== null
  if (news === 'license') return facts.licensor !== null
  // Studio business is read by a person, from the sources.
  if (news === 'business') return false
  if (news === 'cast') return cast.length > 0
  if (news === 'staff') return staff.length > 0
  if (news === 'premiere') return dates.some(({ role }) => STARTS.has(role))
  return true
}
