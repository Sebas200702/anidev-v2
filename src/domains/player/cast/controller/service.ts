/**
 * Cast controller: owns the backends, the availability store and the session.
 *
 * @module domains/player/cast/controller/service
 * @remarks
 * Browser-driven sessions (Remote Playback, AirPlay) leave the `<video>` in
 * charge: nothing else to do. Page-driven sessions (Google Cast) expose a
 * {@link CastControl}; the engine decorator routes commands to it and the
 * controller forwards the receiver's changes and the end of the session.
 */
import { playerStore } from '@player/stores/use-player-store/store'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import type { CastTarget, MediaKind } from '@player/types'
import { createStore, type StoreApi } from 'zustand/vanilla'
import { INITIAL_CAST_STATE, listBackends, reduceCast } from '../availability'
import { createAirPlayBackend } from '../backends/airplay'
import { createGoogleCastBackend } from '../backends/google-cast'
import { createRemotePlaybackBackend } from '../backends/remote-playback'
import type {
  BackendHooks,
  CastBackend,
  CastBackendId,
  CastControl,
  CastEvent,
  CastState,
} from '../types'

/** What the controller tells the engine decorator. */
export type CastControllerEvent =
  | { type: 'time' | 'status' | 'ended' }
  /** A page-driven session ended, where the receiver stopped. */
  | { type: 'end'; position: number; wasPlaying: boolean }

/** Options of {@link createCastController}. */
/** Where an engine's castable media comes from. */
export type CastSource = () => CastTarget | undefined

export interface CastControllerOptions {
  backends?: CastBackend[]
  /** Kind of the item playing now; selects which engine is castable. */
  getKind?: () => MediaKind | undefined
}

/** Handle returned by {@link createCastController}. */
export interface CastController {
  readonly store: StoreApi<CastState>
  /** The page-driven session, `undefined` when the browser drives or idle. */
  readonly control: CastControl | undefined
  /** Sets where the castable media of `kind` comes from (`undefined` clears it). */
  bind(kind: MediaKind, source: CastSource | undefined): void
  /** Starts watching targets for the current media; cheap when unchanged. */
  refresh(): void
  /** Ends the page-driven session, if any. */
  stop(): void
  /** Opens the device picker, or ends the session when one is running. */
  toggle(): Promise<void>
  subscribe(listener: (event: CastControllerEvent) => void): () => void
}

const defaultBackends = (): CastBackend[] => [
  createRemotePlaybackBackend(),
  createAirPlayBackend(),
  createGoogleCastBackend(),
]

/** Creates a cast controller. */
export const createCastController = (
  options: CastControllerOptions = {}
): CastController => {
  const backends = options.backends ?? defaultBackends()
  const store = createStore<CastState>()(() => INITIAL_CAST_STATE)
  const listeners = new Set<(event: CastControllerEvent) => void>()
  const getKind =
    options.getKind ?? (() => selectCurrentItem(playerStore.getState())?.kind)
  const sources = new Map<MediaKind, CastSource>()
  const currentTarget = () => {
    const kind = getKind()
    return kind ? sources.get(kind)?.() : undefined
  }
  let watched: unknown
  let stopWatching: Array<() => void> = []
  let control: CastControl | undefined
  let stopControl: (() => void) | undefined

  const send = (event: CastEvent) =>
    store.setState((state) => reduceCast(state, event), true)
  const emit = (event: CastControllerEvent) => {
    for (const listener of listeners) listener(event)
  }
  const releaseControl = () => {
    if (!control) return
    const { position, isPlaying } = control.getSnapshot()
    stopControl?.()
    control = undefined
    stopControl = undefined
    emit({ type: 'end', position, wasPlaying: isPlaying })
  }
  const hooksFor = (id: CastBackendId): BackendHooks => ({
    onAvailability: (value) => send({ type: 'availability', backend: id, value }),
    onConnecting: () => send({ type: 'connecting', backend: id }),
    onConnected: (device) => send({ type: 'connected', backend: id, device }),
    onDisconnected() {
      send({ type: 'disconnected' })
      releaseControl()
    },
  })
  const adopt = (next: CastControl) => {
    control = next
    stopControl = next.subscribe((change) => emit({ type: change }))
  }

  return {
    store,
    get control() {
      return control
    },
    bind(kind, next) {
      if (next) sources.set(kind, next)
      else sources.delete(kind)
    },
    refresh() {
      const target = currentTarget()
      const element = target?.element
      if (element === watched && (target !== undefined) === (watched !== undefined))
        return
      for (const stop of stopWatching) stop()
      stopWatching = []
      watched = element
      if (!target) return send({ type: 'reset' })
      stopWatching = backends.map((backend) =>
        backend.watch(target, hooksFor(backend.id))
      )
    },
    stop() {
      if (!control) return
      control.end()
      send({ type: 'disconnected' })
      releaseControl()
    },
    async toggle() {
      if (control) return this.stop()
      const target = currentTarget()
      const { session } = store.getState()
      const ids = session ? [session.backend] : listBackends(store.getState())
      for (const id of ids) {
        const backend = backends.find((entry) => entry.id === id)
        if (!target || !backend) continue
        try {
          const next = await backend.start(target, hooksFor(id))
          if (next) adopt(next)
          return
        } catch {
          send({ type: 'availability', backend: id, value: 'no' })
        }
      }
      send({ type: 'disconnected' })
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
