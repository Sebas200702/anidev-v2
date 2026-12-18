/**
 * The preview slot: a short try-before-play that is not part of the queue.
 *
 * @module domains/player/services/preview/service
 * @remarks
 * A preview (30 s at most) plays a window of the track's own audio (the
 * card's `audioUrl`) through its own audio element, never through an engine,
 * the queue or the mini-player. The window starts at 30% of tracks longer
 * than 40 s, otherwise at 0 (`computePreviewStart`). `prime` buffers the
 * audio ahead of `start` (card hover, focus or touch, button press), and `start`
 * calls `play()` synchronously on it, so the start is instant. If the main
 * player was playing it is paused while the preview runs and resumed when the
 * preview ends or is stopped. If the viewer starts the main player meanwhile
 * the preview steps aside and nothing is resumed. Each start is reported with
 * `source: 'preview'`.
 */
import type { AudioChain } from '@player/engines/audio-chain/types'
import { sharedAudioChain } from '@player/engines/audio-chain/shared-chain'
import { playbackControls } from '@player/services/coordinator'
import { playerStore as defaultPlayerStore } from '@player/stores/use-player-store/store'
import type { StoreApi } from 'zustand/vanilla'
import {
  alignToWindow,
  measurePreview,
  resolvePreviewOffset,
  seekToOffset,
  watchPreviewEvents,
} from './audio'
import { logPreviewPlay } from './client'
import { PREVIEW_ERROR_RESET_MS, PREVIEW_MAX_SECONDS } from './constants'
import { createPreviewPrimer } from './primer'
import { discard, watchMainPlay } from './step-aside'
import { previewStore } from './store'
import type { PreviewSource, PreviewState } from './types'
import { markPreviewUnavailable } from './unavailable'

/** Collaborators of {@link createPreviewSlot}; defaults are the singletons. */
export interface PreviewDeps {
  store?: StoreApi<PreviewState>
  createAudio?: () => HTMLAudioElement
  chain?: AudioChain
  logPlay?: (musicId: number) => void
  controls?: Pick<typeof playbackControls, 'play' | 'pause'>
  playerStore?: typeof defaultPlayerStore
}

/** Running preview slot. */
export interface PreviewSlot {
  /** Buffers the audio of `musicId` so a following `start` is instant. */
  prime(musicId: number, source?: PreviewSource): void
  /** Drops the audio buffered for `musicId` (its card left the viewport). */
  release(musicId: number): void
  /**
   * Starts the preview of `musicId`, replacing any other one. `play()` runs
   * synchronously, inside the caller's user gesture; the promise settles when
   * the audio started or failed.
   */
  start(musicId: number, source?: PreviewSource): Promise<void>
  /** Ends the preview and resumes the main player if it paused it. */
  stop(): void
  /** Ends the preview without resuming: a real track is about to play. */
  dismiss(): void
}

/** Creates the slot; nothing runs until `prime` or `start`. */
export const createPreviewSlot = (deps: PreviewDeps = {}): PreviewSlot => {
  const store = deps.store ?? previewStore
  const main = deps.playerStore ?? defaultPlayerStore
  const controls = deps.controls ?? playbackControls
  const logPlay = deps.logPlay ?? logPreviewPlay
  const createAudio = deps.createAudio ?? (() => new Audio())
  let audio: HTMLAudioElement | undefined
  let abort: AbortController | undefined
  let hasPausedMain = false
  let unwatch: (() => void) | undefined
  /** Second the current window starts at. */
  let offset = 0
  let resetTimer: ReturnType<typeof setTimeout> | undefined

  const set = (change: Partial<PreviewState>) => store.setState(change)

  const release = () => {
    abort?.abort()
    unwatch?.()
    abort = unwatch = undefined
    if (audio) discard(audio)
    audio = undefined
  }

  const finish = (shouldResume: boolean, status: 'idle' | 'error' = 'idle') => {
    release()
    set({ status, position: 0, duration: 0 })
    clearTimeout(resetTimer)
    if (status === 'error')
      resetTimer = setTimeout(() => {
        if (store.getState().status === 'error') set({ status: 'idle' })
      }, PREVIEW_ERROR_RESET_MS)
    if (hasPausedMain && shouldResume) controls.play()
    hasPausedMain = false
  }

  const onProgress = () => {
    if (!audio) return
    const { position, duration } = measurePreview(audio, offset)
    if (position >= duration) return finish(true)
    set({ position: Math.max(0, position), duration })
  }

  const primer = createPreviewPrimer(createAudio, discard)

  const begin = (
    musicId: number,
    source: PreviewSource | undefined,
    attempt: number
  ): Promise<void> => {
    clearTimeout(resetTimer)
    const wasPaused = hasPausedMain
    const wasMainPlaying = main.getState().playback.status === 'playing'
    release()
    const mine = new AbortController()
    abort = mine
    set({ musicId, status: 'loading', position: 0, duration: 0 })
    const element = primer.take(musicId, source)
    audio = element
    // One fresh element before giving up: a transient failure is common.
    const fail = (): Promise<void> => {
      if (attempt === 0) return begin(musicId, source, 1)
      markPreviewUnavailable(musicId)
      finish(true, 'error')
      return Promise.resolve()
    }
    // A primed element may have failed while it buffered: its `error`
    // event is gone, so waiting for it would leave the ring loading forever.
    if (element.error) return fail()
    watchPreviewEvents(element, () => audio === element, {
      onProgress,
      onEnded: () => finish(true),
      onError: () => void fail(),
    })
    offset = resolvePreviewOffset(element, source)
    seekToOffset(element, offset)
    element.addEventListener(
      'loadedmetadata',
      () => {
        offset = resolvePreviewOffset(element, source)
        alignToWindow(element, offset)
      },
      { once: true }
    )
    // No await before `play()`: it must run inside the click's activation.
    const playing = element.play()
    // Through the shared chain once playing, so the preview follows the
    // viewer's volume and equalizer; a source it cannot read plays as it is.
    void (deps.chain ?? sharedAudioChain).route(element, 'music')
    return playing.then(
      () => {
        if (mine.signal.aborted) return
        // The viewer pressed play on the main player while this one buffered.
        const isMainPlaying = main.getState().playback.status === 'playing'
        if (isMainPlaying && !wasMainPlaying && !wasPaused) return finish(false)
        if (!wasPaused && isMainPlaying) {
          controls.pause()
          hasPausedMain = true
        } else hasPausedMain = wasPaused
        set({ status: 'playing', duration: PREVIEW_MAX_SECONDS })
        logPlay(musicId)
        unwatch = watchMainPlay(main, () => finish(false))
      },
      (error: unknown) => {
        if (audio !== element) return
        // Autoplay refused (no user activation yet): show the error, but the
        // track is fine, so it is neither retried nor marked unavailable.
        const isBlocked =
          error instanceof DOMException && error.name === 'NotAllowedError'
        if (isBlocked) return finish(true, 'error')
        return fail()
      }
    )
  }

  return {
    prime(musicId, source) {
      const { status, musicId: activeId } = store.getState()
      const isActive = status === 'playing' || status === 'loading'
      if (!(isActive && activeId === musicId)) primer.prime(musicId, source)
    },
    release: (musicId) => primer.release(musicId),
    start: (musicId, source) => begin(musicId, source, 0),
    stop: () => finish(true),
    dismiss: () => finish(false),
  }
}

/** The page's preview slot. */
export const previewSlot = createPreviewSlot()
