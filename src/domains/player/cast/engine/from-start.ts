/**
 * A work just opened can still carry the end of the one before it, or a saved
 * place at its very end: on the TV either would show "Up next" at once.
 *
 * @module domains/player/cast/engine/from-start
 */
import type { ReceiverMedia } from '@player/cast/types'

const END_S = 30

export const fromItsStart = (media: ReceiverMedia): ReceiverMedia => {
  const duration = media.tv?.durationSeconds
  return duration && media.startAt >= duration - END_S
    ? { ...media, startAt: 0 }
    : media
}
