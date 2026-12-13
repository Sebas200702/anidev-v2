/**
 * The preview slot: a short try-before-play that is not part of the queue.
 *
 * @module domains/player/services/preview/service
 * @remarks
 * A preview (30 s at most) plays through its own audio element, never through
 * an engine, the queue or the mini-player. If the main player was playing it
 * is paused while the preview runs and resumed when the preview ends or is
 * stopped. If the viewer starts the main player meanwhile the preview steps
 * aside and nothing is resumed. Each start is reported with
 * `source: 'preview'`.
 */
import { playbackControls } from '@player/services/coordinator'
import { playerStore as defaultPlayerStore } from '@player/stores/use-player-store/store'
import type { StoreApi } from 'zustand/vanilla'
import { fetchPreviewUrl, logPreviewPlay } from './client'
import { PREVIEW_MAX_SECONDS } from './constants'
import { getFallbackStart, getFallbackUrl } from './fallback'
import { previewStore } from './store'
import type { PreviewState } from './types'

/** Collaborators of {@link createPreviewSlot}; defaults are the singletons. */
export interface PreviewDeps {
  store?: StoreApi<PreviewState>
  createAudio?: () => HTMLAudioElement
  fetchUrl?: (
    musicId: number,
    signal?: AbortSignal
  ) => Promise<string | undefined>
  logPlay?: (musicId: number) => void
  controls?: Pick<typeof playbackControls, 'play' | 'pause'>
  playerStore?: typeof defaultPlayerStore
}

/** Running preview slot. */
export interface PreviewSlot {
  /** Starts the preview of `musicId`, replacing any other one. */
  start(musicId: number): Promise<void>
  /** Ends the preview and resumes the main player if it paused it. */
  stop(): void
}

/** Creates the slot; nothing runs until `start`. */
export const createPreviewSlot = (deps: PreviewDeps = {}): PreviewSlot => {
  const store = deps.store ?? previewStore
  const main = deps.playerStore ?? defaultPlayerStore
  const controls = deps.controls ?? playbackControls
  const fetchUrl = deps.fetchUrl ?? fetchPreviewUrl
  const logPlay = deps.logPlay ?? logPreviewPlay
  const createAudio = deps.createAudio ?? (() => new Audio())
  let audio: HTMLAudioElement | undefined
  let abort: AbortController | undefined
  let hasPausedMain = false
  let unwatch: (() => void) | undefined
  /** Second the current window starts at (non-zero for the fallback). */
  let offset = 0

  const set = (change: Partial<PreviewState>) => store.setState(change)

  const release = () => {
    abort?.abort()
    abort = undefined
    unwatch?.()
    unwatch = undefined
    if (audio) {
      audio.pause()
      audio.removeAttribute('src')
      audio = undefined
    }
  }

  const finish = (shouldResume: boolean, status: 'idle' | 'error' = 'idle') => {
    release()
    set({ status, position: 0, duration: 0 })
    if (hasPausedMain && shouldResume) controls.play()
    hasPausedMain = false
  }

  const watchMain = () =>
    main.subscribe((state, previous) => {
      if (
        state.playback.status === 'playing' &&
        previous.playback.status !== 'playing'
      )
        finish(false)
    })

  const onProgress = () => {
    if (!audio) return
    const hasDuration = Number.isFinite(audio.duration) && audio.duration > 0
    const remaining = hasDuration ? audio.duration - offset : Infinity
    const duration = Math.min(PREVIEW_MAX_SECONDS, remaining)
    const elapsed = audio.currentTime - offset
    if (elapsed >= duration) return finish(true)
    set({ position: Math.max(0, elapsed), duration })
  }

  return {
    async start(musicId) {
      const wasPaused = hasPausedMain
      release()
      const mine = new AbortController()
      abort = mine
      set({ musicId, status: 'loading', position: 0, duration: 0 })
      const url = await fetchUrl(musicId, mine.signal)
      if (mine.signal.aborted) return
      const element = createAudio()
      audio = element
      offset = 0
      element.src = url ?? getFallbackUrl(musicId)
      if (!url)
        // No match: play a window of the track's own audio, past the intro.
        element.addEventListener('loadedmetadata', () => {
          if (audio !== element) return
          offset = getFallbackStart(element.duration)
          element.currentTime = offset
        })
      // A released element can still fire (clearing `src` raises `error`).
      const ifCurrent = (run: () => void) => () => {
        if (audio === element) run()
      }
      element.addEventListener('timeupdate', ifCurrent(onProgress))
      element.addEventListener(
        'ended',
        ifCurrent(() => finish(true))
      )
      element.addEventListener(
        'error',
        ifCurrent(() => finish(true, 'error'))
      )
      try {
        await element.play()
      } catch (error) {
        // Autoplay refused (no user activation yet): stay silent, no ring.
        const isBlocked =
          error instanceof DOMException && error.name === 'NotAllowedError'
        if (audio === element) finish(true, isBlocked ? 'idle' : 'error')
        return
      }
      if (mine.signal.aborted) return
      if (!wasPaused && main.getState().playback.status === 'playing') {
        controls.pause()
        hasPausedMain = true
      } else hasPausedMain = wasPaused
      set({ status: 'playing', duration: PREVIEW_MAX_SECONDS })
      logPlay(musicId)
      unwatch = watchMain()
    },
    stop: () => finish(true),
  }
}

/** The page's preview slot. */
export const previewSlot = createPreviewSlot()
