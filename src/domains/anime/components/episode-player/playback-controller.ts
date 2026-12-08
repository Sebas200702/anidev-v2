/**
 * HLS.js + native HLS/HTML5 playback controller and source helpers.
 *
 * @module domains/anime/components/episode-player/playback-controller
 */
import Hls from 'hls.js'
import type {
  AudioTrackGroup,
  EpisodePlaybackSource,
  EpisodePlayerProps,
  EpisodeSubtitleTrack,
  PlayerStatus,
  QualityOption,
} from './types'

const APPLE_HLS_MIME = 'application/vnd.apple.mpegurl'
const MAX_RECOVERY_ATTEMPTS = 1

export type FatalErrorKind = 'network' | 'media' | 'unsupported' | 'other'

export interface VideoElementLike {
  src: string
  canPlayType(type: string): string
  removeAttribute?(name: string): void
  load?(): void
}

export interface TextTrackLike {
  label: string
  language: string
  mode: string
}

export interface HlsErrorPayload {
  fatal: boolean
  type: string
  details?: string
}

export interface HlsInstanceLike {
  levels: ReadonlyArray<{ height?: number }>
  currentLevel: number
  loadSource(url: string): void
  attachMedia(media: HTMLMediaElement): void
  destroy(): void
  startLoad(startPosition?: number): void
  recoverMediaError(): void
  on(event: string, handler: (...args: unknown[]) => void): void
}

export interface HlsConstructorLike {
  isSupported(): boolean
  Events: {
    MANIFEST_PARSED: string
    ERROR: string
  }
  ErrorTypes: {
    NETWORK_ERROR: string
    MEDIA_ERROR: string
  }
  new (config?: Record<string, unknown>): HlsInstanceLike
}

export interface PlaybackCallbacks {
  onLevels: (levels: QualityOption[]) => void
  onStatus: (status: PlayerStatus) => void
  onFatalError: (kind: FatalErrorKind, details: string) => void
}

export interface PlaybackController {
  setQuality: (levelIndex: number) => void
  destroy: () => void
}

export function sortSourcesByPriority(
  sources: ReadonlyArray<EpisodePlaybackSource>
): EpisodePlaybackSource[] {
  return [...sources].sort((a, b) => a.priority - b.priority || a.id - b.id)
}

export function resolveInitialAudio(
  sources: EpisodePlayerProps['sources']
): AudioTrackGroup | null {
  if (sources.sub.length > 0) return 'sub'
  if (sources.dub.length > 0) return 'dub'
  return null
}

export function formatSourceLabel(source: EpisodePlaybackSource): string {
  const base = source.serverName?.trim() || source.provider
  return source.quality ? `${base} (${source.quality})` : base
}

export function extractQualityOptions(
  levels: ReadonlyArray<{ height?: number }>
): QualityOption[] {
  const byHeight = new Map<number, QualityOption>()

  levels.forEach((level, levelIndex) => {
    const height = level.height ?? 0
    if (height > 0 && !byHeight.has(height)) {
      byHeight.set(height, {
        levelIndex,
        height,
        label: `${height}p`,
      })
    }
  })

  return [...byHeight.values()].sort((a, b) => b.height - a.height)
}

export function applySubtitleSelection(
  textTracks: ArrayLike<TextTrackLike> | undefined,
  selectedSubtitleId: number | null,
  subtitles: ReadonlyArray<EpisodeSubtitleTrack>
): void {
  if (!textTracks) return
  const selected =
    selectedSubtitleId === null
      ? null
      : (subtitles.find((track) => track.id === selectedSubtitleId) ?? null)

  for (let i = 0; i < textTracks.length; i++) {
    const track = textTracks[i]
    if (!track) continue
    const matches =
      selected !== null &&
      (track.label === selected.language ||
        track.language === selected.language)
    track.mode = matches ? 'showing' : 'disabled'
  }
}

function attachDirectSource(
  video: VideoElementLike,
  url: string,
  callbacks: PlaybackCallbacks
): PlaybackController {
  let destroyed = false
  video.src = url
  callbacks.onLevels([])
  callbacks.onStatus('ready')

  return {
    setQuality: () => {},
    destroy: () => {
      if (destroyed) return
      destroyed = true
      video.removeAttribute?.('src')
      video.load?.()
    },
  }
}

export function attachPlaybackSource(
  video: VideoElementLike,
  source: EpisodePlaybackSource,
  callbacks: PlaybackCallbacks,
  HlsCtor: HlsConstructorLike = Hls as unknown as HlsConstructorLike
): PlaybackController {
  const format = source.format.toLowerCase()

  if (format === 'mp4' || format === 'webm') {
    return attachDirectSource(video, source.url, callbacks)
  }

  if (format === 'hls') {
    if (HlsCtor.isSupported()) {
      callbacks.onStatus('loading')
      const hls = new HlsCtor({
        enableWorker: true,
        lowLatencyMode: false,
      })

      let destroyed = false
      let networkRetries = 0
      let mediaRetries = 0

      const destroy = () => {
        if (destroyed) return
        destroyed = true
        hls.destroy()
      }

      hls.on(HlsCtor.Events.MANIFEST_PARSED, () => {
        if (destroyed) return
        callbacks.onLevels(extractQualityOptions(hls.levels))
        callbacks.onStatus('ready')
      })

      hls.on(HlsCtor.Events.ERROR, (_event: unknown, rawData: unknown) => {
        if (destroyed) return
        const data = rawData as HlsErrorPayload | undefined
        if (!data?.fatal) return

        const details = data.details ?? 'Playback error'

        if (data.type === HlsCtor.ErrorTypes.NETWORK_ERROR) {
          if (networkRetries < MAX_RECOVERY_ATTEMPTS) {
            networkRetries += 1
            hls.startLoad()
            return
          }
          destroy()
          callbacks.onFatalError('network', details)
          return
        }

        if (data.type === HlsCtor.ErrorTypes.MEDIA_ERROR) {
          if (mediaRetries < MAX_RECOVERY_ATTEMPTS) {
            mediaRetries += 1
            hls.recoverMediaError()
            return
          }
          destroy()
          callbacks.onFatalError('media', details)
          return
        }

        destroy()
        callbacks.onFatalError('other', details)
      })

      hls.loadSource(source.url)
      hls.attachMedia(video as unknown as HTMLMediaElement)

      return {
        setQuality: (levelIndex: number) => {
          if (destroyed) return
          hls.currentLevel = levelIndex
        },
        destroy,
      }
    }

    if (video.canPlayType(APPLE_HLS_MIME)) {
      return attachDirectSource(video, source.url, callbacks)
    }

    callbacks.onFatalError(
      'unsupported',
      'HLS playback is not supported in this browser'
    )
    return { setQuality: () => {}, destroy: () => {} }
  }

  return attachDirectSource(video, source.url, callbacks)
}
