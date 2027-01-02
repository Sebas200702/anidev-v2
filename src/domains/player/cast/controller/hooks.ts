/**
 * What each backend reports, turned into controller events.
 *
 * @module domains/player/cast/controller/hooks
 */
import type { BackendHooks, CastBackendId, CastEvent } from '@player/cast/types'

/** Hooks of one backend; a disconnection also releases the control. */
export const createHooks =
  (send: (event: CastEvent) => void, release: () => void) =>
  (id: CastBackendId): BackendHooks => ({
    onAvailability: (value) =>
      send({ type: 'availability', backend: id, value }),
    onConnecting: () => send({ type: 'connecting', backend: id }),
    onConnected: (device) => send({ type: 'connected', backend: id, device }),
    onDisconnected() {
      send({ type: 'disconnected' })
      release()
    },
  })
