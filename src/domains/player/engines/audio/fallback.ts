/**
 * Falls back to the audio when the preferred video of a track cannot load.
 *
 * @module domains/player/engines/audio/fallback
 */
import type { MusicItem } from '@player/types'
import type { MusicChanges } from './changes-types'
import type { MusicElements } from './elements'
import { VIDEO_LOAD_RETRY_DELAYS_MS, VIDEO_LOAD_TIMEOUT_MS } from './constants'
import { createLoadGuard } from './failure'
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
  /** Runs before a failed video reloads (drops pending element recovery). */
  beforeRetry?: () => void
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
  void changes.reportFailure(signal, 'video', getItemUrl(target, 'video'))
}

/** Resolves after `ms`, or at once when `signal` aborts. */
const pause = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', done)
      resolve()
    }
    const timer = setTimeout(done, ms)
    signal.addEventListener('abort', done)
  })

/** Waits for the video, reloading it after a transient `error` event. */
const waitForVideo = async (wait: LoadWait, signal: AbortSignal) => {
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await waitUntilReady(wait.element, signal)
    } catch (error) {
      const delay = VIDEO_LOAD_RETRY_DELAYS_MS[attempt]
      const isElementError =
        error instanceof Error && error.message === 'audio-error'
      if (!isElementError || delay === undefined || signal.aborted) throw error
      await pause(delay, signal)
      if (signal.aborted) throw error
      wait.beforeRetry?.()
      wait.element.load()
    }
  }
}

/**
 * Waits until the element can play. A video that keeps failing or stalls past
 * the limit hands the track over to its audio instead of failing it.
 */
export const waitForLoad = async (wait: LoadWait): Promise<void> => {
  const isVideo = wait.element !== wait.elements.audio
  const guard = createLoadGuard(wait.signal, VIDEO_LOAD_TIMEOUT_MS)
  try {
    if (isVideo) await waitForVideo(wait, guard.signal)
    else await waitUntilReady(wait.element, wait.signal)
  } catch (error) {
    if (!isVideo || wait.signal.aborted) throw error
    await playAudioInstead(wait)
  } finally {
    guard.dispose()
  }
}
