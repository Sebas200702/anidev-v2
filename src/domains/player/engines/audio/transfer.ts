/**
 * Moves playback to another source of the same track without losing the
 * position.
 *
 * @module domains/player/engines/audio/transfer
 * @remarks
 * Audio and video are two elements: the new one loads and seeks, starts only
 * after `canplay` and, when the old one still plays, the two channels
 * crossfade for 150 ms. The music engine pauses the old one when the switch
 * starts, so the new one then starts alone at the same position. A version or resolution change keeps the same
 * element, so it reloads in place and resumes at the same second.
 */
import { MODE_CROSSFADE_MS } from './constants'
import type { AudioGraph } from './graph'
import { loadSource } from './load-source'
import { pause } from './ready'
import { setElementRate } from './rate'

/** Inputs of {@link transferPlayback}. */
export interface TransferOptions {
  from: HTMLMediaElement
  to: HTMLMediaElement
  url: string
  graph: AudioGraph
  rate: number
  signal: AbortSignal
  /** Reloads after a transient element error (a video behind a flaky proxy). */
  retry?: boolean
  /**
   * Whether `to` should play once it takes over; asked after the load, so a
   * pause made meanwhile counts. Defaults to whether `from` was playing.
   */
  wantsPlay?: () => boolean
  /** Called once `to` is ready, right before it takes over. */
  onSwap: () => void
  /** Called when the hand-over fails after `onSwap`: `from` is active again. */
  onRevert?: () => void
}

export { loadSource }

/** Drift between the two elements tolerated at the hand-over. */
const CATCH_UP_SECONDS = 0.3

/**
 * Loads `url` into `to` at the position of `from` and hands playback over.
 *
 * @throws When the new source cannot load or the transfer is aborted; `from`
 * is left untouched.
 */
export const transferPlayback = async ({
  from,
  to,
  url,
  graph,
  rate,
  signal,
  retry,
  wantsPlay,
  onSwap,
  onRevert,
}: TransferOptions): Promise<void> => {
  const position = from.currentTime
  const wasPlaying = !from.paused
  const wants = wantsPlay ?? (() => wasPlaying)
  if (from === to) {
    await loadSource(to, url, signal, position, retry)
    to.currentTime = position
    onSwap()
    if (!wants()) return
    try {
      await to.play()
    } catch (error) {
      onRevert?.()
      throw error
    }
    return
  }
  setElementRate(to, rate)
  await loadSource(to, url, signal, position, retry)
  // `from` kept playing while `to` loaded: catch up without a needless seek.
  if (Math.abs(to.currentTime - from.currentTime) > CATCH_UP_SECONDS)
    to.currentTime = from.currentTime
  onSwap()
  if (!wants()) {
    from.pause()
    return
  }
  try {
    await graph.connect(to)
    graph.setChannel(to, wasPlaying ? 0 : 1)
    await to.play()
  } catch (error) {
    // `from` never stopped: give it back its place instead of emptying the
    // element that is now active.
    to.pause()
    graph.setChannel(from, 1)
    onRevert?.()
    throw error
  }
  // `from` was paused when the hand-over started: nothing to fade out.
  if (!wasPlaying) {
    from.pause()
    return
  }
  const seconds = MODE_CROSSFADE_MS / 1000
  // The video may have spent seconds buffering its first frames while the
  // audio kept playing: line up once more before the crossfade.
  if (Math.abs(to.currentTime - from.currentTime) > CATCH_UP_SECONDS)
    to.currentTime = from.currentTime
  graph.rampChannel(to, 1, seconds)
  graph.rampChannel(from, 0, seconds)
  await pause(MODE_CROSSFADE_MS, signal)
  from.pause()
  graph.setChannel(from, 1)
}

/** Puts a source back after a failed in-place change, best effort. */
export const restoreSource = async (
  element: HTMLMediaElement,
  url: string,
  position: number,
  wasPlaying: boolean
): Promise<void> => {
  try {
    await loadSource(element, url, new AbortController().signal)
    element.currentTime = position
    if (wasPlaying) await element.play()
  } catch {
    // The element keeps failing: the engine's own error event reports it.
  }
}
