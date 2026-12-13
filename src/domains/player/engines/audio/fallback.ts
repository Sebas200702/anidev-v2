/**
 * Falls back to the audio when the preferred video of a track cannot load.
 *
 * @module domains/player/engines/audio/fallback
 */
import type { MusicItem } from '@player/types'
import type { MusicChanges } from './changes-types'
import type { MusicElements } from './elements'
import { VIDEO_LOAD_TIMEOUT_MS } from './constants'
import { createLoadGuard, reportFailure } from './failure'
import { getItemUrl } from './helpers'
import { waitUntilReady } from './ready'

/** Inputs of {@link waitForLoad}. */
export interface LoadWait {
  target: MusicItem
  /** Element whose source was just set (the video one for a video track). */
  element: HTMLMediaElement
  signal: AbortSignal
  elements: MusicElements
  changes: MusicChanges
  rate: number
}

/**
 * Loads the track as audio and words why the video was left out. The stored
 * preference stays Video, so the next track tries its video again.
 */
const playAudioInstead = async ({
  target,
  element: failed,
  signal,
  elements,
  changes,
  rate,
}: LoadWait): Promise<void> => {
  failed.removeAttribute('src')
  failed.load()
  changes.fallBackToAudio()
  const audio = elements.get('audio')
  elements.activate(audio)
  audio.src = getItemUrl(target, 'audio')
  audio.playbackRate = rate
  const ready = waitUntilReady(audio, signal)
  audio.load()
  await ready
  void reportFailure(signal, 'video', getItemUrl(target, 'video'))
}

/**
 * Waits until the element can play. A video that fails or stalls past the
 * limit hands the track over to its audio instead of failing it.
 */
export const waitForLoad = async (wait: LoadWait): Promise<void> => {
  const isVideo = wait.element !== wait.elements.audio
  const guard = createLoadGuard(wait.signal, VIDEO_LOAD_TIMEOUT_MS)
  try {
    await waitUntilReady(wait.element, isVideo ? guard.signal : wait.signal)
  } catch (error) {
    if (!isVideo || wait.signal.aborted) throw error
    await playAudioInstead(wait)
  } finally {
    guard.dispose()
  }
}
