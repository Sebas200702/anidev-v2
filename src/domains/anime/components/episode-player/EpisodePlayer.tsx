/**
 * EpisodePlayer React island (`client:load`).
 *
 * Plays signed HLS streams via `hls.js` with native HLS/MP4/WebM fallback,
 * manual ABR quality selection, sub/dub + server switching, WebVTT subtitles,
 * and throttled watch-progress persistence.
 *
 * @module domains/anime/components/episode-player/EpisodePlayer
 */
import { useEffect, useId, useMemo, useReducer, useRef } from 'react'
import {
  applySubtitleSelection,
  attachPlaybackSource,
  formatSourceLabel,
  type PlaybackController,
  resolveInitialAudio,
  sortSourcesByPriority,
} from './playback-controller'
import type {
  AudioTrackGroup,
  EpisodePlayerProps,
  PlayerStatus,
  QualityOption,
} from './types'
import { createProgressTracker } from './watch-progress'

export interface EpisodePlayerState {
  audio: AudioTrackGroup | null
  sourceIndex: number
  qualityLevels: QualityOption[]
  selectedQuality: number
  selectedSubtitleId: number | null
  status: PlayerStatus
  errorMessage: string | null
  retryToken: number
}

export type EpisodePlayerAction =
  | { type: 'SELECT_AUDIO'; audio: AudioTrackGroup }
  | { type: 'SELECT_SOURCE'; sourceIndex: number }
  | { type: 'SET_LEVELS'; levels: QualityOption[] }
  | { type: 'SET_QUALITY'; levelIndex: number }
  | { type: 'SELECT_SUBTITLE'; subtitleId: number | null }
  | { type: 'SET_STATUS'; status: PlayerStatus }
  | { type: 'FATAL_ERROR'; activeGroupCount: number; message: string }
  | { type: 'RETRY' }

export function createInitialPlayerState(
  sources: EpisodePlayerProps['sources']
): EpisodePlayerState {
  return {
    audio: resolveInitialAudio(sources),
    sourceIndex: 0,
    qualityLevels: [],
    selectedQuality: -1,
    selectedSubtitleId: null,
    status: 'idle',
    errorMessage: null,
    retryToken: 0,
  }
}

export function episodePlayerReducer(
  state: EpisodePlayerState,
  action: EpisodePlayerAction
): EpisodePlayerState {
  switch (action.type) {
    case 'SELECT_AUDIO':
      return {
        ...state,
        audio: action.audio,
        sourceIndex: 0,
        qualityLevels: [],
        selectedQuality: -1,
        status: 'loading',
        errorMessage: null,
      }
    case 'SELECT_SOURCE':
      return {
        ...state,
        sourceIndex: action.sourceIndex,
        qualityLevels: [],
        selectedQuality: -1,
        status: 'loading',
        errorMessage: null,
      }
    case 'SET_LEVELS':
      return {
        ...state,
        qualityLevels: action.levels,
      }
    case 'SET_QUALITY':
      return {
        ...state,
        selectedQuality: action.levelIndex,
      }
    case 'SELECT_SUBTITLE':
      return {
        ...state,
        selectedSubtitleId: action.subtitleId,
      }
    case 'SET_STATUS':
      return {
        ...state,
        status: action.status,
      }
    case 'FATAL_ERROR': {
      const nextIndex = state.sourceIndex + 1
      if (nextIndex < action.activeGroupCount) {
        return {
          ...state,
          sourceIndex: nextIndex,
          qualityLevels: [],
          selectedQuality: -1,
          status: 'loading',
          errorMessage: null,
        }
      }
      return {
        ...state,
        status: 'error',
        errorMessage: action.message,
      }
    }
    case 'RETRY':
      return {
        ...state,
        status: 'loading',
        errorMessage: null,
        retryToken: state.retryToken + 1,
      }
  }
}

export function EpisodePlayer({
  malId,
  episodeId,
  episodeNumber,
  episodeTitle,
  poster,
  sources,
  subtitles,
  initialTime = 0,
}: EpisodePlayerProps) {
  const serverSelectId = useId()
  const qualitySelectId = useId()
  const subtitleSelectId = useId()

  const sortedSources = useMemo(
    () => ({
      sub: sortSourcesByPriority(sources.sub),
      dub: sortSourcesByPriority(sources.dub),
    }),
    [sources.sub, sources.dub]
  )

  const [state, dispatch] = useReducer(
    episodePlayerReducer,
    sortedSources,
    createInitialPlayerState
  )

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const controllerRef = useRef<PlaybackController | null>(null)
  const appliedInitialTimeRef = useRef(false)

  const progressTracker = useMemo(
    () =>
      createProgressTracker({
        malId,
        episodeId,
        episodeNumber,
      }),
    [malId, episodeId, episodeNumber]
  )

  const activeGroup = state.audio ? sortedSources[state.audio] : []
  const activeSource = activeGroup[state.sourceIndex] ?? null

  useEffect(() => {
    const video = videoRef.current
    if (!video || !activeSource || state.retryToken < 0) return

    const controller = attachPlaybackSource(video, activeSource, {
      onLevels: (levels) => dispatch({ type: 'SET_LEVELS', levels }),
      onStatus: (status) => dispatch({ type: 'SET_STATUS', status }),
      onFatalError: (_kind, details) =>
        dispatch({
          type: 'FATAL_ERROR',
          activeGroupCount: activeGroup.length,
          message: `Playback failed (${details}).`,
        }),
    })

    controllerRef.current = controller

    return () => {
      controller.destroy()
      if (controllerRef.current === controller) {
        controllerRef.current = null
      }
    }
  }, [activeSource, activeGroup.length, state.retryToken])

  useEffect(() => {
    controllerRef.current?.setQuality(state.selectedQuality)
  }, [state.selectedQuality])

  useEffect(() => {
    applySubtitleSelection(
      videoRef.current?.textTracks,
      state.selectedSubtitleId,
      subtitles
    )
  }, [state.selectedSubtitleId, subtitles])

  if (sortedSources.sub.length === 0 && sortedSources.dub.length === 0) {
    return (
      <section
        aria-label="Episode player"
        className="rounded-editorial border border-border bg-surface-raised p-8 text-center"
      >
        <p role="status" className="font-body text-sm text-on-surface-muted">
          No playable video sources are available for this episode.
        </p>
      </section>
    )
  }

  const videoLabel = episodeTitle
    ? `Episode ${episodeNumber}: ${episodeTitle}`
    : `Episode ${episodeNumber}`

  const hasSub = sortedSources.sub.length > 0
  const hasDub = sortedSources.dub.length > 0

  return (
    <section
      aria-label="Episode player"
      className="flex flex-col gap-3 rounded-editorial border border-border bg-surface-raised p-3 sm:p-4"
    >
      <div className="relative aspect-video w-full overflow-hidden rounded-editorial bg-black">
        {/* biome-ignore lint/a11y/useMediaCaption: subtitle tracks are rendered dynamically from episode metadata */}
        <video
          ref={videoRef}
          controls
          playsInline
          crossOrigin="anonymous"
          poster={poster ?? undefined}
          aria-label={videoLabel}
          className="h-full w-full"
          onLoadedMetadata={(event) => {
            if (appliedInitialTimeRef.current || initialTime <= 0) return
            const video = event.currentTarget
            if (
              Number.isFinite(video.duration) &&
              initialTime < video.duration
            ) {
              video.currentTime = initialTime
            }
            appliedInitialTimeRef.current = true
          }}
          onTimeUpdate={(event) => {
            const video = event.currentTarget
            void progressTracker.onTimeUpdate(video.currentTime, video.duration)
          }}
          onPause={(event) => {
            const video = event.currentTarget
            void progressTracker.onPause(video.currentTime, video.duration)
          }}
          onEnded={(event) => {
            const video = event.currentTarget
            void progressTracker.onEnded(video.currentTime, video.duration)
          }}
        >
          {subtitles.map((track) => (
            <track
              key={track.id}
              kind="subtitles"
              src={track.url}
              srcLang={track.language}
              label={track.language}
              default={state.selectedSubtitleId === track.id}
            />
          ))}
        </video>

        {state.status === 'error' && state.errorMessage && (
          <div
            role="alert"
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-surface/90 p-6 text-center"
          >
            <p className="font-body text-sm text-on-surface">
              {state.errorMessage}
            </p>
            <button
              type="button"
              onClick={() => dispatch({ type: 'RETRY' })}
              className="rounded-editorial border-2 border-border-strong bg-brand-700 px-4 py-1.5 font-label text-xs uppercase tracking-[0.18em] text-on-brand transition hover:bg-brand-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
        <fieldset
          aria-label="Audio track"
          className="inline-flex items-center gap-1 border-0 p-0"
        >
          {hasSub && (
            <button
              type="button"
              aria-pressed={state.audio === 'sub'}
              onClick={() => dispatch({ type: 'SELECT_AUDIO', audio: 'sub' })}
              className={`rounded-editorial border px-3 py-1 font-label text-xs uppercase tracking-wider transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                state.audio === 'sub'
                  ? 'border-brand-500 bg-brand-700 text-on-brand'
                  : 'border-border-strong bg-surface text-on-surface-muted hover:text-on-surface'
              }`}
            >
              Sub
            </button>
          )}
          {hasDub && (
            <button
              type="button"
              aria-pressed={state.audio === 'dub'}
              onClick={() => dispatch({ type: 'SELECT_AUDIO', audio: 'dub' })}
              className={`rounded-editorial border px-3 py-1 font-label text-xs uppercase tracking-wider transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${
                state.audio === 'dub'
                  ? 'border-brand-500 bg-brand-700 text-on-brand'
                  : 'border-border-strong bg-surface text-on-surface-muted hover:text-on-surface'
              }`}
            >
              Dub
            </button>
          )}
        </fieldset>

        <div className="flex items-center gap-1.5">
          <label
            htmlFor={serverSelectId}
            className="font-label text-xs uppercase tracking-wider text-on-surface-subtle"
          >
            Server
          </label>
          <select
            id={serverSelectId}
            aria-label="Video server"
            value={state.sourceIndex}
            onChange={(event) =>
              dispatch({
                type: 'SELECT_SOURCE',
                sourceIndex: Number(event.target.value),
              })
            }
            className="rounded-editorial border border-border-strong bg-surface px-2.5 py-1 font-body text-xs text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {activeGroup.map((source, index) => (
              <option key={source.id} value={index}>
                {formatSourceLabel(source)}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1.5">
          <label
            htmlFor={qualitySelectId}
            className="font-label text-xs uppercase tracking-wider text-on-surface-subtle"
          >
            Quality
          </label>
          <select
            id={qualitySelectId}
            aria-label="Video quality"
            value={state.selectedQuality}
            onChange={(event) =>
              dispatch({
                type: 'SET_QUALITY',
                levelIndex: Number(event.target.value),
              })
            }
            className="rounded-editorial border border-border-strong bg-surface px-2.5 py-1 font-body text-xs text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            <option value={-1}>Auto</option>
            {state.qualityLevels.map((option) => (
              <option key={option.levelIndex} value={option.levelIndex}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        {subtitles.length > 0 && (
          <div className="flex items-center gap-1.5">
            <label
              htmlFor={subtitleSelectId}
              className="font-label text-xs uppercase tracking-wider text-on-surface-subtle"
            >
              Subtitles
            </label>
            <select
              id={subtitleSelectId}
              aria-label="Subtitles"
              value={state.selectedSubtitleId ?? ''}
              onChange={(event) => {
                const value = event.target.value
                dispatch({
                  type: 'SELECT_SUBTITLE',
                  subtitleId: value === '' ? null : Number(value),
                })
              }}
              className="rounded-editorial border border-border-strong bg-surface px-2.5 py-1 font-body text-xs text-on-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              <option value="">Off</option>
              {subtitles.map((track) => (
                <option key={track.id} value={track.id}>
                  {track.language}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </section>
  )
}
