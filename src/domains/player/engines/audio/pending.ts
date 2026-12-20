/**
 * The change in flight of the music engine.
 *
 * @module domains/player/engines/audio/pending
 * @remarks
 * Only one mode, version or resolution change runs at a time. Choosing what
 * already plays while another change loads cancels that change instead of
 * reloading the playing element, which would silence it. The tracker also
 * keeps the viewer's latest play/pause intent: the playing element is paused
 * when a switch starts, so the element no longer says what the viewer wants.
 */
import type { MusicSession } from './session'
import type { MusicSelection } from './types'

/** `true` when both selections point at the same files. */
export const isSameSelection = (a: MusicSelection, b: MusicSelection) =>
  a.mode === b.mode && a.version === b.version && a.resolution === b.resolution

/** What the tracker needs from the engine. */
export interface PendingDeps {
  getActive: () => HTMLMediaElement
  onSwitching: (isSwitching: boolean) => void
  patch: (change: Partial<MusicSession>) => void
}

/** Creates the tracker of one engine. */
export const createPendingChange = (deps: PendingDeps) => {
  let current: AbortController | undefined
  let loading: HTMLMediaElement | undefined
  let isRunning = false
  let wantsPlay = false
  return {
    /**
     * Replaces the change in flight; `to` is the element it loads and
     * `isPlaying` what the viewer hears now (kept while a change runs).
     */
    begin(to: HTMLMediaElement, isPlaying: boolean): AbortController {
      current?.abort()
      if (!isRunning) wantsPlay = isPlaying
      isRunning = true
      loading = to
      current = new AbortController()
      return current
    },
    isCurrent: (change: AbortController) => current === change,
    /** `true` when no change was ever started or the last one was cancelled. */
    isIdle: () => current === undefined,
    isRunning: () => isRunning,
    /** Marks `change` as over, unless a newer one replaced it. */
    finish(change: AbortController): void {
      if (current === change) isRunning = false
    },
    wantsPlay: () => wantsPlay,
    /** Records a play or pause of the viewer while a change runs. */
    setWantsPlay(isPlaying: boolean): void {
      wantsPlay = isPlaying
    },
    /** Drops the change in flight and frees what it was loading. */
    cancel(): void {
      if (!current || !isRunning) return
      current.abort()
      current = undefined
      isRunning = false
      if (loading && loading !== deps.getActive()) {
        loading.removeAttribute('src')
        loading.load()
      }
      deps.patch({
        isSwitching: false,
        isBuffering: false,
        pendingMode: undefined,
        notice: undefined,
      })
      deps.onSwitching(false)
    },
  }
}
