/**
 * The engine's `<video>` element: creation, snapshot and subtitle tracks.
 *
 * @module domains/player/engines/episode/video
 */
import type { EngineSnapshot, EngineStatus } from '@player/types'
import {
  enforceSingleSubtitleTrack,
  guardSingleSubtitleTrack,
} from './languages'
import type { EpisodeSubtitle } from './types'

/** Creates the one `<video>` the engine plays on. */
export const createVideoElement = (): HTMLVideoElement => {
  const video = document.createElement('video')
  video.playsInline = true
  video.crossOrigin = 'anonymous'
  video.preload = 'auto'
  video.className = 'size-full bg-shade object-contain'
  return video
}

const finite = (value: number) =>
  Number.isFinite(value) && value > 0 ? value : 0

/** Engine status from the element's flags. */
const getVideoStatus = (
  video: Pick<HTMLVideoElement, 'paused' | 'ended' | 'error'>,
  isLoading: boolean
): EngineStatus => {
  if (video.error) return 'error'
  if (isLoading) return 'loading'
  if (video.ended) return 'ended'
  return video.paused ? 'paused' : 'playing'
}

/** Point-in-time snapshot of the element. */
export const readSnapshot = (
  video: HTMLVideoElement,
  isLoading: boolean,
  qualityHeight?: number
): EngineSnapshot => ({
  position: finite(video.currentTime),
  duration: finite(video.duration),
  buffered:
    video.buffered.length > 0
      ? video.buffered.end(video.buffered.length - 1)
      : 0,
  status: getVideoStatus(video, isLoading),
  qualityHeight,
})

/** Label each video should show, read by its subtitle guard. */
const activeLabels = new WeakMap<
  HTMLVideoElement,
  { label: string | null; stop?: () => void }
>()

/** Starts (once per element) the guard that undoes the browser's own picks. */
const guardTracks = (video: HTMLVideoElement, label: string | null): void => {
  const held = activeLabels.get(video) ?? { label }
  held.label = label
  activeLabels.set(video, held)
  const { textTracks } = video
  if (held.stop || typeof textTracks?.addEventListener !== 'function') return
  held.stop = guardSingleSubtitleTrack(
    textTracks,
    () => activeLabels.get(video)?.label ?? null,
    () => document.pictureInPictureElement === video
  )
}

/**
 * Replaces the subtitle `<track>` children and shows only the active one.
 *
 * @param video - The engine's element
 * @param tracks - Soft subtitle tracks of the chosen option
 * @param active - Label of the track to show, `null` for none
 * @returns The elements built, in the order of `tracks`
 */
export const syncSubtitleTracks = (
  video: HTMLVideoElement,
  tracks: readonly EpisodeSubtitle[],
  active: string | null,
  create: (tag: 'track') => HTMLTrackElement = (tag) =>
    document.createElement(tag)
): HTMLTrackElement[] => {
  for (const old of video.querySelectorAll?.('track[data-episode]') ?? [])
    old.remove()
  const elements = tracks.map((track) => {
    const element = create('track')
    element.kind = 'subtitles'
    element.src = track.src
    element.srclang = track.srcLang
    element.label = track.label
    element.dataset.episode = ''
    video.append(element)
    return element
  })
  enforceSingleSubtitleTrack(video.textTracks, active)
  guardTracks(video, active)
  return elements
}

/** Changes the speed of the element alone, not the person's preference. */
export const rateSetterOf =
  (video: HTMLVideoElement) =>
  (rate: number): void => {
    video.playbackRate = rate
  }
