/**
 * Moves playback to another source of the same track without losing the
 * position.
 *
 * @module domains/player/engines/audio/transfer
 * @remarks
 * Audio and video are two elements: the new one loads and seeks while the old
 * one keeps playing, starts only after `canplay`, and the two channels
 * crossfade for 150 ms. A version or resolution change keeps the same
 * element, so it reloads in place and resumes at the same second.
 */
import { MODE_CROSSFADE_MS } from './constants'
import type { AudioGraph } from './graph'
import { waitUntilReady } from './ready'

/** Inputs of {@link transferPlayback}. */
export interface TransferOptions {
  from: HTMLMediaElement
  to: HTMLMediaElement
  url: string
  graph: AudioGraph
  rate: number
  signal: AbortSignal
  /** Called once `to` is ready, right before it takes over. */
  onSwap: () => void
  /** Called when the hand-over fails after `onSwap`: `from` is active again. */
  onRevert?: () => void
}

/** Drift between the two elements tolerated at the hand-over. */
const CATCH_UP_SECONDS = 0.3

/** Resolves after `ms`, or at once when `signal` aborts. */
const delay = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    const done = () => {
      clearTimeout(timer)
      signal.removeEventListener('abort', done)
      resolve()
    }
    const timer = setTimeout(done, ms)
    signal.addEventListener('abort', done)
  })

/** Loads `url` into `element` and waits until it can play. */
export const loadSource = async (
  element: HTMLMediaElement,
  url: string,
  signal: AbortSignal,
  position = 0
) => {
  element.src = url
  // Seeking as soon as the metadata is known makes `canplay` fire at the
  // target, instead of at 0 followed by a second, slow seek.
  const seek = () => {
    element.currentTime = position
  }
  if (position > 0) element.addEventListener('loadedmetadata', seek)
  const ready = waitUntilReady(element, signal)
  element.load()
  try {
    await ready
  } finally {
    // A failed or aborted load must not seek the next track of this element.
    element.removeEventListener('loadedmetadata', seek)
  }
}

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
  onSwap,
  onRevert,
}: TransferOptions): Promise<void> => {
  const position = from.currentTime
  const wasPlaying = !from.paused
  if (from === to) {
    await loadSource(to, url, signal, position)
    to.currentTime = position
    onSwap()
    if (!wasPlaying) return
    try {
      await to.play()
    } catch (error) {
      onRevert?.()
      throw error
    }
    return
  }
  to.playbackRate = rate
  await loadSource(to, url, signal, position)
  // `from` kept playing while `to` loaded: catch up without a needless seek.
  if (Math.abs(to.currentTime - from.currentTime) > CATCH_UP_SECONDS)
    to.currentTime = from.currentTime
  onSwap()
  if (!wasPlaying) {
    from.pause()
    return
  }
  try {
    await graph.connect(to)
    graph.setChannel(to, 0)
    await to.play()
  } catch (error) {
    // `from` never stopped: give it back its place instead of emptying the
    // element that is now active.
    to.pause()
    graph.setChannel(from, 1)
    onRevert?.()
    throw error
  }
  const seconds = MODE_CROSSFADE_MS / 1000
  // The video may have spent seconds buffering its first frames while the
  // audio kept playing: line up once more before the crossfade.
  if (Math.abs(to.currentTime - from.currentTime) > CATCH_UP_SECONDS)
    to.currentTime = from.currentTime
  graph.rampChannel(to, 1, seconds)
  graph.rampChannel(from, 0, seconds)
  await delay(MODE_CROSSFADE_MS, signal)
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
