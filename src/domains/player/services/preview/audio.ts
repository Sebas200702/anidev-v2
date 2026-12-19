/**
 * Audio element helpers of the preview slot.
 *
 * @module domains/player/services/preview/audio
 */
import { computePreviewStart } from '@player/utils/preview-window'
import { PREVIEW_MAX_SECONDS } from './constants'
import type { PreviewSource } from './types'

/** URL of a track's own audio, the one its card carries as `audioUrl`. */
export const getPreviewAudioUrl = (
  musicId: number,
  source?: PreviewSource
): string => source?.audioUrl ?? `/media/music/${musicId}/audio`

/** Points `element` at `url` and asks the browser for its metadata only (a
 * 30 s preview must not download whole files). */
export const loadPreviewAudio = (
  element: HTMLAudioElement,
  url: string
): HTMLAudioElement => {
  element.preload = 'metadata'
  element.src = url
  return element
}

/** Second the preview of the loaded element starts at. */
export const resolvePreviewOffset = (
  element: HTMLAudioElement,
  source?: PreviewSource
): number =>
  computePreviewStart(
    Number.isFinite(element.duration) && element.duration > 0
      ? element.duration
      : source?.duration
  )

/**
 * Moves `element` to the start of its window without ever going backwards, so
 * a late metadata event cannot undo progress. Safe before the metadata is
 * known: the browser keeps the value as the default start position.
 */
export const seekToOffset = (
  element: HTMLAudioElement,
  offset: number
): void => {
  if (element.currentTime < offset) element.currentTime = offset
}

/**
 * Corrects the position once the real metadata is known: back into the
 * track when a wrong card duration parked it past the end, forward to the
 * window start otherwise. A running preview is never moved back.
 */
export const alignToWindow = (
  element: HTMLAudioElement,
  offset: number
): void => {
  const isPastEnd =
    Number.isFinite(element.duration) &&
    element.currentTime >= element.duration - 0.5
  if (isPastEnd || element.currentTime < offset) element.currentTime = offset
}

/** Seconds played of the window and its length (30 s, or what is left). */
export const measurePreview = (
  element: HTMLAudioElement,
  offset: number
): { position: number; duration: number } => {
  const hasDuration = Number.isFinite(element.duration) && element.duration > 0
  const remaining = hasDuration ? element.duration - offset : Infinity
  return {
    position: element.currentTime - offset,
    duration: Math.min(PREVIEW_MAX_SECONDS, remaining),
  }
}

/** Handlers of {@link watchPreviewEvents}. */
export interface PreviewEventHandlers {
  onProgress: () => void
  onEnded: () => void
  onError: () => void
}

/**
 * Wires the element's events to `handlers`, ignoring them once `isCurrent`
 * is false (a released element can still fire: clearing `src` raises `error`).
 */
export const watchPreviewEvents = (
  element: HTMLAudioElement,
  isCurrent: () => boolean,
  handlers: PreviewEventHandlers
): void => {
  const guard = (run: () => void) => () => {
    if (isCurrent()) run()
  }
  element.addEventListener('timeupdate', guard(handlers.onProgress))
  element.addEventListener('ended', guard(handlers.onEnded))
  element.addEventListener('error', guard(handlers.onError))
}

/**
 * Positions `element` on its preview window and re-aligns once its metadata
 * (duration) is known.
 *
 * @param setOffset - Receives the window start (seconds) each time it is resolved
 */
export const armPreviewWindow = (
  element: HTMLAudioElement,
  source: PreviewSource | undefined,
  setOffset: (offset: number) => void
): void => {
  const initial = resolvePreviewOffset(element, source)
  setOffset(initial)
  seekToOffset(element, initial)
  element.addEventListener(
    'loadedmetadata',
    () => {
      const resolved = resolvePreviewOffset(element, source)
      setOffset(resolved)
      alignToWindow(element, resolved)
    },
    { once: true }
  )
}
