/**
 * hls.js wiring for one source attach.
 *
 * @module domains/player/engines/episode/driver/hls-attach
 * @remarks
 * A fatal media error is recovered once, and a fatal network error twice after
 * the first frame; any other fatal error is reported:
 * before the first frame as an `error` event on the element (which rejects the
 * attach), after it through `onFatal`.
 */
import { pickAudioRendition } from '@streaming/languages/audio-rendition'
import { buildHlsConfig } from './hls-config'
import type { HlsConstructorLike, HlsInstanceLike } from './types'

const MAX_MEDIA_RECOVERIES = 1
const MAX_NETWORK_RECOVERIES = 2

/** Inputs of {@link attachHls}. */
export interface HlsAttachInput {
  Hls: HlsConstructorLike
  video: HTMLVideoElement
  source: { url: string; format: string; audioLanguage?: string }
  startAt: number
  /** Reports a fatal error after the first frame. */
  onFatal: () => void
  onLevel: (height: number) => void
  /** Whether the first frame was already reached. */
  isReady: () => boolean
  /** Filled with the level heights each time a manifest is parsed. */
  heights: number[]
}

/** Starts hls.js on the element; returns the instance and a reload hook. */
export const attachHls = (input: HlsAttachInput) => {
  const { Hls, video, source, startAt, onFatal, onLevel, isReady, heights } =
    input
  let recoveries = 0
  let networkRecoveries = 0
  const instance: HlsInstanceLike = new Hls(buildHlsConfig(startAt))
  // Once per manifest: a later pick in the audio menu must not be undone.
  let isAudioChosen = false
  if (Hls.Events.AUDIO_TRACKS_UPDATED) {
    instance.on(Hls.Events.AUDIO_TRACKS_UPDATED, () => {
      const tracks = instance.audioTracks ?? []
      if (isAudioChosen || tracks.length === 0) return
      isAudioChosen = true
      const index = pickAudioRendition(tracks, source.audioLanguage)
      if (index >= 0 && index !== instance.audioTrack)
        instance.audioTrack = index
    })
  }
  instance.on(Hls.Events.MANIFEST_PARSED, () => {
    for (const level of instance.levels) heights.push(level.height ?? 0)
  })
  instance.on(Hls.Events.LEVEL_SWITCHED, ((
    _: unknown,
    data: { level: number }
  ) => onLevel(instance.levels[data.level]?.height ?? 0)) as never)
  instance.on(Hls.Events.ERROR, ((
    _: unknown,
    data: { fatal: boolean; type: string }
  ) => {
    if (!data.fatal) return
    if (
      data.type === Hls.ErrorTypes.MEDIA_ERROR &&
      recoveries < MAX_MEDIA_RECOVERIES
    ) {
      recoveries += 1
      instance.recoverMediaError()
      return
    }
    if (
      isReady() &&
      Hls.ErrorTypes.NETWORK_ERROR !== undefined &&
      data.type === Hls.ErrorTypes.NETWORK_ERROR &&
      networkRecoveries < MAX_NETWORK_RECOVERIES
    ) {
      networkRecoveries += 1
      instance.startLoad()
      return
    }
    if (isReady()) onFatal()
    else video.dispatchEvent(new Event('error'))
  }) as never)
  const reload = () => {
    // A manifest parsed again lists its levels again.
    heights.length = 0
    isAudioChosen = false
    networkRecoveries = 0
    instance.loadSource(source.url)
    instance.startLoad(startAt || -1)
  }
  instance.loadSource(source.url)
  instance.attachMedia(video)
  return { instance, reload }
}
