/**
 * Adapter from the Cast Web Sender framework to `CastControl`.
 *
 * @module domains/player/cast/backends/google-session
 */
import type { CastChange, CastControl } from '@player/cast/types'
import type { CastTextTrack } from '@player/types'
import { toLoadRequest } from './google-request'
import { createReceiverSettings } from './google-settings'
import { isPlayingNow, snapshotOf } from './google-snapshot'
import { activeIdsOf } from './google-tracks'
import type { CastGlobals } from './sdk-types'

const noop = () => undefined

/** Seconds from the end within which an idle receiver counts as finished. */
const END_TOLERANCE = 2

/** `chrome.cast.media.IdleReason` values the adapter reacts to. */
const IDLE_FINISHED = 'FINISHED'
const IDLE_ERROR = 'ERROR'

/** Controls the current Cast session as a page-driven remote. */
export const createGoogleControl = (globals: CastGlobals): CastControl => {
  const { framework } = globals.cast
  const player = new framework.RemotePlayer()
  const controller = new framework.RemotePlayerController(player)
  const listeners = new Set<(change: CastChange) => void>()
  const session = () => framework.CastContext.getInstance().getCurrentSession()
  let last = snapshotOf(player)
  let sawPlaying = false
  /** The receiver could not play the media; cleared when it plays again. */
  let hasFailed = false
  /**
   * Last position the receiver reached (or the load's start): an idle or
   * failed receiver reports 0, and handing back 0 would restart the episode.
   */
  let anchor = 0
  /** Subtitle tracks of the loaded media; ids are positions in this list. */
  let textTracks: CastTextTrack[] | undefined
  let isLoading = false
  /** Counts loads: only the latest one clears `isLoading` and flushes. */
  let loadCount = 0
  const settings = createReceiverSettings({
    globals,
    session,
    isLoading: () => isLoading,
    reload: (media) => control.load(media),
    position: () => control.getSnapshot().position,
  })
  const notify = (change: CastChange) => {
    for (const listener of listeners) listener(change)
  }
  // An idle receiver is not a finished one: it also idles while replacing
  // the media (INTERRUPTED) and when it cannot play it (ERROR), often before
  // it knows the duration. Only FINISHED, with a known duration, is the end.
  const onIdle = () => {
    const reason = session()?.getMediaSession()?.idleReason
    if (reason === IDLE_ERROR) {
      // Surface the failure; the viewer decides whether to stop casting. It
      // is never the end of the episode.
      hasFailed = true
      sawPlaying = false
      notify('error')
      return
    }
    const hasDuration = last.duration > 0
    const isAtEnd = last.position >= last.duration - END_TOLERANCE
    if (sawPlaying && reason === IDLE_FINISHED && hasDuration && isAtEnd) {
      sawPlaying = false
      notify('ended')
    }
  }
  const onChange = () => {
    if (isPlayingNow(player)) hasFailed = false
    const next = snapshotOf(player, hasFailed)
    sawPlaying ||= next.isPlaying
    if (next.position > 0) anchor = next.position
    if (next.position !== last.position) notify('time')
    if (next.isPlaying !== last.isPlaying) notify('status')
    // `last` still holds the position and duration from before the idle.
    if (player.playerState === 'IDLE' && last.isPlaying) onIdle()
    last = next
  }
  const change = framework.RemotePlayerEventType.ANY_CHANGE
  controller.addEventListener(change, onChange)
  const control: CastControl = {
    play() {
      if (player.isPaused) controller.playOrPause()
    },
    pause() {
      if (!player.isPaused) controller.playOrPause()
    },
    seek(seconds) {
      player.currentTime = seconds
      controller.seek()
    },
    setVolume(volume) {
      player.volumeLevel = volume
      controller.setVolumeLevel()
    },
    getSnapshot() {
      const snapshot = snapshotOf(player, hasFailed)
      return snapshot.position > 0
        ? snapshot
        : { ...snapshot, position: anchor }
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    async load(media) {
      sawPlaying = false
      hasFailed = false
      anchor = media.startAt
      textTracks = media.textTracks
      const current = settings.onLoad(media)
      loadCount += 1
      const mine = loadCount
      isLoading = true
      try {
        const error = await session()?.loadMedia(
          toLoadRequest(globals, current)
        )
        if (error) throw new Error(`Cast load failed: ${error}`)
      } finally {
        if (mine === loadCount) {
          isLoading = false
          settings.flush()
        }
      }
    },
    setTextTrack(language) {
      const request = new globals.chrome.cast.media.EditTracksInfoRequest(
        activeIdsOf(textTracks, language)
      )
      session()?.getMediaSession()?.editTracksInfo(request, noop, noop)
    },
    setRate: settings.setRate,
    setTextStyle: settings.setTextStyle,
    end() {
      controller.removeEventListener(change, onChange)
      listeners.clear()
      session()?.endSession(true)
    },
  }
  return control
}
