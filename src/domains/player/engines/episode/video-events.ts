/**
 * Bridges the `<video>` element's events to engine events and the recorder.
 *
 * @module domains/player/engines/episode/video-events
 */
import { isInRoom } from '@player/services/room-state'
import type { playerStore } from '@player/stores/use-player-store/store'
import type { EngineEvent } from '@player/types'
import type { EpisodeContext } from './context'
import { swapSubtitleMode } from './languages'
import { PIP_ENTER_EVENT, PIP_LEAVE_EVENT, pipStore } from './pip'
import { episodeSessionStore, patchSession } from './session'

/**
 * Progress sync is best effort: the recorder already wrote the local copy, so
 * a failed request must not surface as an unhandled rejection.
 */
const settleSync = (sync: Promise<void> | undefined): void => {
  Promise.resolve(sync).catch(() => undefined)
}

/** Wires the element; returns the function that unbinds everything. */
export const bindVideoEvents = (
  ctx: EpisodeContext,
  emit: (event: EngineEvent) => void,
  store: typeof playerStore
): (() => void) => {
  const { video } = ctx
  const dims = () =>
    [
      video.currentTime,
      Number.isFinite(video.duration) ? video.duration : 0,
    ] as const
  const handlers: Record<string, () => void> = {
    timeupdate() {
      emit({ type: 'timeupdate' })
      settleSync(ctx.recorder?.onTimeUpdate(...dims()))
    },
    ended() {
      emit({ type: 'ended' })
      settleSync(ctx.recorder?.onEnded(...dims()))
    },
    playing() {
      patchSession({ isBuffering: false })
      if (episodeSessionStore.getState().resume.prompt === 'ask')
        patchSession({ resume: { prompt: 'none', savedAt: 0 } })
      emit({ type: 'statuschange' })
    },
    pause() {
      emit({ type: 'statuschange' })
      if (!video.ended) settleSync(ctx.recorder?.onPause(...dims()))
    },
    enterpictureinpicture() {
      pipStore.setState({ isOpen: true })
      swapSubtitleMode(video.textTracks, 'hidden', 'showing')
      ctx.watchCues?.()
    },
    leavepictureinpicture() {
      pipStore.setState({ isOpen: false })
      swapSubtitleMode(video.textTracks, 'showing', 'hidden')
      ctx.watchCues?.()
    },
    [PIP_ENTER_EVENT]: () => pipStore.setState({ isOpen: true }),
    [PIP_LEAVE_EVENT]: () => pipStore.setState({ isOpen: false }),
    waiting: () => patchSession({ isBuffering: true }),
    canplay: () => patchSession({ isBuffering: false }),
    ratechange() {
      // A nudge moves only `playbackRate`; every chosen speed sets both.
      if (isInRoom()) return
      store.setState((state) => ({
        playback: { ...state.playback, rate: video.playbackRate },
      }))
    },
  }
  for (const [type, handler] of Object.entries(handlers))
    video.addEventListener(type, handler)
  const onPageHide = () => ctx.recorder?.flush(...dims())
  if (typeof window !== 'undefined')
    window.addEventListener('pagehide', onPageHide)
  return () => {
    for (const [type, handler] of Object.entries(handlers))
      video.removeEventListener(type, handler)
    pipStore.setState({ isOpen: false })
    if (typeof window !== 'undefined')
      window.removeEventListener('pagehide', onPageHide)
  }
}
