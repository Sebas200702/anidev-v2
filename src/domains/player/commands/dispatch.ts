/**
 * Public command API: `dispatch(command)` routed through the transport.
 *
 * @module domains/player/commands/dispatch
 * @remarks
 * Usable from vanilla scripts (`data-theme-play` buttons, quick search) as
 * well as React: it only touches the framework-free store.
 */
import { createPlayback } from '@player/stores/use-player-store/initial'
import { playerStore } from '@player/stores/use-player-store/store'
import { applyCommand, getCurrentUid } from '@player/services/queue'
import { createQueueFamilies } from '@player/services/queue-families'
import { LocalTransport, type QueueTransport } from '@player/services/transport'
import type { PlayerCommand } from '@player/types'
import { type CommandInput, createCommand } from './envelope'

/** Applies a confirmed command to the store, keeping playback in step. */
const applyToFamily = createQueueFamilies()

const applyToStore = (command: PlayerCommand): void => {
  playerStore.setState((state) => {
    const apply = state.prefs.queue.isCombined ? applyCommand : applyToFamily
    const queue = apply(state.queue, command)
    if (queue === state.queue) return state
    const uid = getCurrentUid(queue) ?? null
    if (uid === state.playback.uid) return { queue }
    const kind = queue.items[uid ?? '']?.kind
    // Songs and trailers do not inherit the speed of an episode.
    const isSameKind =
      kind === state.queue.items[state.playback.uid ?? '']?.kind
    const startRate = kind === 'episode' ? state.prefs.controls.rate : 1
    const rate = isSameKind ? state.playback.rate : startRate
    return {
      queue,
      playback: createPlayback(uid ?? undefined, 0, 'loading', rate),
    }
  })
}

/** What the viewer adds on purpose may repeat; what the player adds may not. */
const allowRepeatsIf = (
  input: CommandInput,
  isAllowed: boolean
): CommandInput => {
  if (!isAllowed) return input
  if (input.type === 'enqueue' || input.type === 'playNext')
    return input.item.origin === 'auto'
      ? input
      : { ...input, allowRepeats: true }
  if (input.type === 'enqueueMany')
    return input.items.some((item) => item.origin === 'auto')
      ? input
      : { ...input, allowRepeats: true }
  return input
}

let stopRemote: () => void = () => {}
let transport: QueueTransport = new LocalTransport(applyToStore)

/**
 * Replaces the transport (party mode installs its own) and applies the
 * commands it receives from other participants.
 */
export const setTransport = (next: QueueTransport): void => {
  stopRemote()
  transport = next
  stopRemote = next.onRemote(applyToStore)
}

/** Restores the local transport. */
export const resetTransport = (): void =>
  setTransport(new LocalTransport(applyToStore))

/**
 * Issues a command through the active transport.
 *
 * @returns The full command that was sent.
 * @example
 * dispatch({ type: 'playNow', item })
 */
export const dispatch = (input: CommandInput): PlayerCommand => {
  const { queue, prefs } = playerStore.getState()
  const command = createCommand(
    allowRepeatsIf(input, prefs.queue.allowRepeats),
    queue.revision
  )
  transport.send(command)
  return command
}
