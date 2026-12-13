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
}

const delay = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms))

/** Loads `url` into `element` and waits until it can play. */
export const loadSource = async (
  element: HTMLMediaElement,
  url: string,
  signal: AbortSignal
) => {
  element.src = url
  const ready = waitUntilReady(element, signal)
  element.load()
  await ready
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
}: TransferOptions): Promise<void> => {
  const position = from.currentTime
  const wasPlaying = !from.paused
  if (from === to) {
    await loadSource(to, url, signal)
    to.currentTime = position
    onSwap()
    if (wasPlaying) await to.play()
    return
  }
  to.playbackRate = rate
  await loadSource(to, url, signal)
  to.currentTime = position
  onSwap()
  if (!wasPlaying) {
    from.pause()
    return
  }
  await graph.connect(to)
  const seconds = MODE_CROSSFADE_MS / 1000
  graph.setChannel(to, 0)
  await to.play()
  graph.rampChannel(to, 1, seconds)
  graph.rampChannel(from, 0, seconds)
  await delay(MODE_CROSSFADE_MS)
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
