/**
 * Makes this device's player show and play what the room says.
 *
 * @module domains/party/session/player-bridge
 * @remarks
 * The room state is copied into the player's store; the coordinator then loads
 * and plays it like any other queue. A manga position is one reader's page, so
 * a chapter is shared but nobody's page moves.
 */
import type { PartyPlaybackState, PartyQueueItem } from '@party/schemas'
import { derivePosition } from '@party/utils/playback-position'
import { localControls } from '@player/services/coordinator'
import { playerStore } from '@player/stores/use-player-store/store'
import type { MediaItem, PlaybackState } from '@player/types'
import { getPositionAt } from '@player/utils/playback-position'
import { serverNow } from './clock'
import { SEEK_GAP_SECONDS } from './plan-sync'
import { partySessionStore } from './store'
import { toPlayerItem } from '@party/utils/to-party-item'
import type { PartySessionState } from './types'

/** Gap worth a jump on a stopped picture. */
const PAUSED_GAP_SECONDS = 0.05

const converted = new WeakMap<PartyQueueItem, MediaItem>()

/** Same item in, same object out: rows do not redraw for nothing. */
const toItem = (item: PartyQueueItem): MediaItem => {
  const known = converted.get(item)
  if (known) return known
  const made = toPlayerItem(item)
  converted.set(item, made)
  return made
}

/** Second (or page) the room is at right now. */
export const roomPosition = (playback: PartyPlaybackState): number =>
  derivePosition(playback, serverNow())

const isPaged = (state: PartySessionState) =>
  state.items[state.playback?.uid ?? '']?.kind === 'manga'

const copyQueue = (state: PartySessionState) => {
  const order = [...state.order]
  const { queue } = playerStore.getState()
  return {
    ...queue,
    items: Object.fromEntries(
      order.map((uid) => [uid, toItem(state.items[uid])])
    ),
    order,
    playOrder: order,
    cursor: order.indexOf(state.playback?.uid ?? ''),
    history: [],
    shuffle: { ...queue.shuffle, enabled: false },
    repeat: 'off' as const,
    revision: queue.revision + 1,
  }
}

const startPlayback = (state: PartySessionState): PlaybackState => {
  const { playback } = state
  const uid = playback?.uid ?? null
  const isPlaying = playback?.status === 'playing'
  const active = isPlaying && !state.isAway ? 'loading' : 'paused'
  return {
    uid,
    status: uid === null ? 'idle' : active,
    positionAt: {
      position: playback && !isPaged(state) ? roomPosition(playback) : 0,
      wallClock: Date.now(),
    },
    rate: playback?.rate ?? 1,
  }
}

/** Moves the item already on to the room's second, status and speed. */
const followPlayback = (state: PartySessionState) => {
  const { playback } = state
  if (!playback || state.isAway || isPaged(state)) return
  const local = playerStore.getState().playback
  const target = roomPosition(playback)
  const gap = Math.abs(target - getPositionAt(local, Date.now()))
  const isPlaying = playback.status === 'playing'
  // Still loading: it starts from here and the sync loop closes the rest.
  if (isPlaying && (local.status === 'loading' || local.isLoading)) {
    // Held at the start until now: it plays as soon as it can.
    playerStore.setState({ playback: { ...local, status: 'loading' } })
    return
  }
  // Everyone stops on the same frame; while playing, small gaps are nudged.
  if (gap > (isPlaying ? SEEK_GAP_SECONDS : PAUSED_GAP_SECONDS))
    localControls.seek(target)
  if (local.rate !== playback.rate) localControls.setRate(playback.rate)
  if (isPlaying) localControls.play()
  else localControls.pause()
}

/** Copies the room into the player. */
export const applyToPlayer = (
  state: PartySessionState,
  previous: PartySessionState
): void => {
  const hasQueueChanged =
    state.items !== previous.items || state.order !== previous.order
  if (!hasQueueChanged && state.playback === previous.playback) return
  const isOther =
    playerStore.getState().playback.uid !== (state.playback?.uid ?? null)
  playerStore.setState({
    queue: copyQueue(state),
    ...(isOther ? { playback: startPlayback(state) } : {}),
  })
  if (!isOther && state.playback !== previous.playback) followPlayback(state)
}

/** Joins the room's playback again after this device stopped on its own. */
export const resumeHere = (): void => {
  const { playback, isAway } = partySessionStore.getState()
  if (!playback || isAway) return
  localControls.seek(roomPosition(playback))
  localControls.play()
  partySessionStore.setState({ isHeld: false })
}

/**
 * Stops this device while the page shows something else, so two things never
 * play at once, and joins again afterwards. The room goes on for the others.
 */
export const setAway = (isAway: boolean): void => {
  const { playback, isAway: wasAway } = partySessionStore.getState()
  if (isAway === wasAway) return
  partySessionStore.setState({ isAway })
  if (isAway) localControls.pause()
  else if (playback?.status === 'playing') resumeHere()
}
