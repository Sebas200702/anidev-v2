/**
 * Hidden low-quality video used for timeline previews when the source has no
 * storyboard (E10 fallback).
 *
 * @module domains/player/engines/episode/previews/video-preview
 * @remarks
 * Lazy and cheap on purpose: nothing is opened until the viewer first points
 * at the timeline, HLS is pinned to its lowest level, the element is muted and
 * only preloads metadata, and seeks are throttled so a fast scrub does not
 * queue dozens of range requests. One instance per source; `dispose` releases
 * the media.
 */
import {
  createSourceDriver,
  type DriverDeps,
} from '@player/engines/episode/driver'
import { createVideoElement } from '@player/engines/episode/video'
import { PREVIEW_SEEK_INTERVAL_MS } from './constants'
import type { PreviewVideo } from './types'
import { createSeekThrottle } from './util'

/** Collaborators and options, replaced in tests. */
export interface VideoPreviewDeps {
  createVideo?: () => HTMLVideoElement
  driver?: DriverDeps
  intervalMs?: number
  /** Called once when the source cannot be opened. */
  onUnavailable?: () => void
}

/** Controller of the preview video. */
export interface VideoPreview {
  /** The element to draw in the preview bubble. */
  element: HTMLVideoElement
  /** Shows the frame at `time`; opens the source on the first call. */
  show(time: number): void
  dispose(): void
}

/** @param source - The source the preview video opens */
export const createVideoPreview = (
  source: PreviewVideo,
  deps: VideoPreviewDeps = {}
): VideoPreview => {
  const element = (deps.createVideo ?? createVideoElement)()
  element.muted = true
  element.preload = 'metadata'
  element.className = 'size-full bg-shade object-cover'
  const driver = createSourceDriver(element, deps.driver)
  const controller = new AbortController()
  let isReady = false
  let isOpening = false
  let isDisposed = false
  let wanted = 0
  const seek = createSeekThrottle((time) => {
    if (isReady && !isDisposed) element.currentTime = time
  }, deps.intervalMs ?? PREVIEW_SEEK_INTERVAL_MS)

  const fail = () => {
    if (isDisposed) return
    dispose()
    deps.onUnavailable?.()
  }
  const open = async () => {
    isOpening = true
    try {
      const { heights } = await driver.attach(source, {
        startAt: 0,
        signal: controller.signal,
        onFatal: fail,
        onLevel: () => undefined,
      })
      const lowest = Math.min(...heights.filter((height) => height > 0))
      if (Number.isFinite(lowest)) driver.setLevel(lowest)
      isReady = true
      seek(wanted)
    } catch {
      fail()
    }
  }
  function dispose() {
    isDisposed = true
    seek.cancel()
    controller.abort()
    driver.destroy()
  }

  return {
    element,
    show(time) {
      if (isDisposed) return
      wanted = time
      if (isReady) seek(time)
      else if (!isOpening) void open()
    },
    dispose,
  }
}
