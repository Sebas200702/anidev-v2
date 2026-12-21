/**
 * Media Session API wiring: metadata plus handlers mapped to commands.
 *
 * @module domains/player/services/media-session/service
 * @remarks
 * Gives media keys, lock-screen and headset controls. Play, pause and seek
 * go through the playback controls; previous and next are queue commands.
 */
import { dispatch } from '@player/commands'
import type { PlaybackControls } from '@player/services/coordinator'
import { getCurrentUid } from '@player/services/queue'
import { playerStore } from '@player/stores/use-player-store/store'
import { getPositionAt } from '@player/utils/playback-position'

/** Collaborators, replaced in tests. */
export interface MediaSessionDeps {
  session?: MediaSession
  createMetadata?: (init: MediaMetadataInit) => MediaMetadata
  controls: PlaybackControls
  store?: typeof playerStore
}

const ACTIONS: MediaSessionAction[] = [
  'play',
  'pause',
  'previoustrack',
  'nexttrack',
  'seekto',
  'seekbackward',
  'seekforward',
]

/**
 * Publishes the current item to the OS and routes its controls.
 *
 * @returns A function that clears the metadata and the handlers
 */
export const createMediaSession = (deps: MediaSessionDeps): (() => void) => {
  const session =
    deps.session ??
    (typeof navigator === 'undefined' ? undefined : navigator.mediaSession)
  if (!session) return () => {}
  const store = deps.store ?? playerStore
  const createMetadata =
    deps.createMetadata ?? ((init) => new MediaMetadata(init))
  const { controls } = deps
  const getJump = () => playerStore.getState().prefs.controls.jumpSeconds
  const seekBy = (seconds: number) =>
    controls.seek(
      Math.max(
        getPositionAt(store.getState().playback, Date.now()) + seconds,
        0
      )
    )

  const handlers: Partial<
    Record<MediaSessionAction, MediaSessionActionHandler>
  > = {
    play: () => controls.play(),
    pause: () => controls.pause(),
    seekto: ({ seekTime }) => {
      if (seekTime !== undefined && seekTime !== null) controls.seek(seekTime)
    },
    seekbackward: ({ seekOffset }) => seekBy(-(seekOffset ?? getJump())),
    seekforward: ({ seekOffset }) => seekBy(seekOffset ?? getJump()),
    nexttrack: () => dispatch({ type: 'next', reason: 'user' }),
    previoustrack: () =>
      dispatch({
        type: 'previous',
        positionSeconds: getPositionAt(store.getState().playback, Date.now()),
      }),
  }
  let isBound = false
  const bind = (isOn: boolean) => {
    if (isOn === isBound) return
    isBound = isOn
    for (const action of ACTIONS)
      session.setActionHandler(action, isOn ? (handlers[action] ?? null) : null)
  }

  const render = () => {
    const { queue, playback } = store.getState()
    const uid = getCurrentUid(queue)
    const item = uid === undefined ? undefined : queue.items[uid]
    // Closed: the OS must not keep controls for what is no longer there.
    bind(Boolean(item))
    session.metadata = item
      ? createMetadata({
          title: item.title,
          artist: item.subtitle ?? '',
          artwork: item.artworkUrl ? [{ src: item.artworkUrl }] : [],
        })
      : null
    if (!item) session.playbackState = 'none'
    else
      session.playbackState =
        playback.status === 'playing' ? 'playing' : 'paused'
    const duration = playback.durationSeconds
    if (item && duration && duration > 0)
      session.setPositionState?.({
        duration,
        position: Math.min(getPositionAt(playback, Date.now()), duration),
        playbackRate: playback.rate,
      })
  }

  render()
  const unsubscribe = store.subscribe((state, previous) => {
    const changed =
      getCurrentUid(state.queue) !== getCurrentUid(previous.queue) ||
      state.playback.status !== previous.playback.status ||
      state.playback.durationSeconds !== previous.playback.durationSeconds ||
      state.playback.rate !== previous.playback.rate
    if (changed) render()
  })
  return () => {
    unsubscribe()
    bind(false)
    session.metadata = null
    session.playbackState = 'none'
  }
}
