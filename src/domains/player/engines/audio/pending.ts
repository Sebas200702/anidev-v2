/**
 * The change in flight of the music engine.
 *
 * @module domains/player/engines/audio/pending
 * @remarks
 * Only one mode, version or resolution change runs at a time. Choosing what
 * already plays while another change loads cancels that change instead of
 * reloading the playing element, which would silence it.
 */
import { patchMusicSession, musicSessionStore } from './session'
import type { MusicSelection } from './types'

/** `true` when both selections point at the same files. */
export const isSameSelection = (a: MusicSelection, b: MusicSelection) =>
  a.mode === b.mode && a.version === b.version && a.resolution === b.resolution

/** What the tracker needs from the engine. */
export interface PendingDeps {
  getActive: () => HTMLMediaElement
  onSwitching: (isSwitching: boolean) => void
}

/** Creates the tracker of one engine. */
export const createPendingChange = (deps: PendingDeps) => {
  let current: AbortController | undefined
  let loading: HTMLMediaElement | undefined
  return {
    /** Replaces the change in flight; `to` is the element it loads. */
    begin(to: HTMLMediaElement): AbortController {
      current?.abort()
      loading = to
      current = new AbortController()
      return current
    },
    isCurrent: (change: AbortController) => current === change,
    /** Drops the change in flight and frees what it was loading. */
    cancel(): boolean {
      if (!current || !musicSessionStore.getState().isSwitching) return true
      current.abort()
      current = undefined
      if (loading && loading !== deps.getActive()) {
        loading.removeAttribute('src')
        loading.load()
      }
      patchMusicSession({
        isSwitching: false,
        pendingMode: undefined,
        notice: undefined,
      })
      deps.onSwitching(false)
      return true
    },
  }
}
