/**
 * A press of the cast button: the first backend that can start wins.
 *
 * @module domains/player/cast/controller/start
 */
import type {
  BackendHooks,
  CastBackend,
  CastBackendId,
  CastControl,
  CastEvent,
  CastState,
} from '@player/cast/types'
import type { CastTarget } from '@player/types'
import type { StoreApi } from 'zustand/vanilla'
import {
  clearCastFailure,
  type FailedBackend,
  reportCastFailure,
} from './failure'

interface StartDeps {
  backends: readonly CastBackend[]
  target: CastTarget | undefined
  store: StoreApi<CastState>
  send: (event: CastEvent) => void
  hooksFor: (id: CastBackendId) => BackendHooks
  adopt: (control: CastControl) => void
  retry: () => unknown
}

/**
 * Tries `ids` in order, writing off the ones that throw.
 *
 * @returns Whether one started (or its picker was simply dismissed)
 */
export const startFirst = async (
  ids: readonly CastBackendId[],
  deps: StartDeps
): Promise<boolean> => {
  const { target, store, send } = deps
  const failed: FailedBackend[] = []
  for (const id of ids) {
    const backend = deps.backends.find((entry) => entry.id === id)
    if (!target || !backend) continue
    const before = store.getState().availability[id]
    try {
      const next = await backend.start(target, deps.hooksFor(id))
      if (next) deps.adopt(next)
      clearCastFailure()
      return true
    } catch {
      failed.push([id, before])
      send({ type: 'availability', backend: id, value: 'no' })
    }
  }
  if (failed.length > 0) {
    send({ type: 'disconnected' })
    reportCastFailure(failed, send, deps.retry)
  }
  return false
}
