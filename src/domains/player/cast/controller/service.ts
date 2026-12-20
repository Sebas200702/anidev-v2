/**
 * Cast controller: owns the backends, the availability store and the session.
 *
 * @module domains/player/cast/controller/service
 * @remarks
 * Browser-driven sessions (Remote Playback, AirPlay) leave the `<video>` in
 * charge; page-driven ones (Google Cast) expose a {@link CastControl} that
 * the decorator commands and the controller forwards.
 */
import { playerStore } from '@player/stores/use-player-store/store'
import { selectCurrentItem } from '@player/stores/use-player-store/selectors'
import type { MediaKind } from '@player/types'
import { createStore } from 'zustand/vanilla'
import {
  INITIAL_CAST_STATE,
  listBackends,
  reduceCast,
} from '@player/cast/availability'
import type {
  BackendHooks,
  CastBackendId,
  CastControl,
  CastEvent,
  CastState,
  RemoteSnapshot,
} from '@player/cast/types'
import { defaultBackends } from './default-backends'
import { observeControl } from './last-seen'
import type {
  CastController,
  CastControllerEvent,
  CastControllerOptions,
  CastSource,
} from './types'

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
  let observed: ReturnType<typeof observeControl> | undefined
  const send = (event: CastEvent) =>
    store.setState((state) => reduceCast(state, event), true)
  const emit = (event: CastControllerEvent) => {
    for (const listener of listeners) listener(event)
  }
  const releaseControl = (final?: RemoteSnapshot) => {
    if (!control) return
    const last = final ?? observed?.get() ?? control.getSnapshot()
    observed?.stop()
    control = undefined
    observed = undefined
    emit({ type: 'end', position: last.position, wasPlaying: last.isPlaying })
  }
  const hooksFor = (id: CastBackendId): BackendHooks => ({
    onAvailability: (value) =>
      send({ type: 'availability', backend: id, value }),
    onConnecting: () => send({ type: 'connecting', backend: id }),
    onConnected: (device) => send({ type: 'connected', backend: id, device }),
    onDisconnected() {
      send({ type: 'disconnected' })
      releaseControl()
    },
  })
  const syncFailure = () =>
    send({ type: 'playback-failed', value: !!control?.getSnapshot().hasFailed })
  const adopt = (next: CastControl) => {
    control = next
    observed = observeControl(next, (change) => {
      syncFailure()
      emit({ type: change })
    })
    syncFailure()
    emit({ type: 'start' })
  }

  return {
    store,
    get control() {
      return control
    },
    bind(kind, next, bindOptions) {
      if (!next) sources.delete(kind)
      else if (!bindOptions?.keep || !sources.has(kind)) sources.set(kind, next)
    },
    isBound: (kind, source) => sources.get(kind) === source,
    unbind(kind, source) {
      if (sources.get(kind) !== source) return false
      sources.delete(kind)
      return true
    },
    refresh() {
      const target = currentTarget()
      const element = target?.element
      if (
        element === watched &&
        (target !== undefined) === (watched !== undefined)
      )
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
      const ending = control // release first: end() may disconnect at once
      releaseControl({ ...ending.getSnapshot() })
      ending.end()
      send({ type: 'disconnected' })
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
