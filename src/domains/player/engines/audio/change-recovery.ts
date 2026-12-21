/**
 * Puts the media elements back after a failed mode/version change.
 *
 * @module domains/player/engines/audio/change-recovery
 */
import { restoreSource } from './transfer'

/** Where the playing element stood before the change started. */
export interface PreviousSource {
  url: string
  position: number
}

/** Best effort; does nothing when a newer change superseded this one. */
export const undoFailedChange = async (
  signal: AbortSignal,
  from: HTMLMediaElement,
  to: HTMLMediaElement,
  previous: PreviousSource,
  wasPlaying: boolean
): Promise<void> => {
  if (signal.aborted) return
  if (from === to)
    return restoreSource(from, previous.url, previous.position, wasPlaying)
  // Stop the failed load from eating the bandwidth of the playing one.
  to.removeAttribute('src')
  to.load()
}
