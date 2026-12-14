/**
 * When the next-episode card shows.
 *
 * @module domains/player/utils/next-card/util
 * @remarks In the last {@link NEXT_CARD_LEAD_S} seconds of playback, so the
 * viewer sees what comes next before the episode ends, and once it ended.
 * Its countdown is as long as the lead, so it reaches zero with the episode.
 */
import type { PlaybackStatus } from '@player/types'

/** Seconds before the end at which the card shows. */
export const NEXT_CARD_LEAD_S = 10

/** Shorter items (clips, previews) never get the card early. */
const MIN_DURATION_S = 60

export interface NextCardInput {
  status: PlaybackStatus
  position: number
  duration: number
  hasNext: boolean
}

export const isNextCardDue = ({
  status,
  position,
  duration,
  hasNext,
}: NextCardInput): boolean => {
  if (!hasNext) return false
  if (status === 'ended') return true
  if (duration < MIN_DURATION_S) return false
  return duration - position <= NEXT_CARD_LEAD_S
}
