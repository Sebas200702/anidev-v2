/**
 * Remote Playback API backend (`video.remote`): zero dependencies.
 *
 * @module domains/player/cast/backends/remote-playback
 * @remarks
 * The browser owns the session: the page keeps driving the same `<video>`
 * and the browser mirrors it to the chosen device. The API never names the
 * device, so the label falls back to a generic one.
 */
import type { CastTarget } from '@player/types'
import type { BackendHooks, CastBackend } from '@player/cast/types'

/** Subset of the Remote Playback API this backend uses. */
interface RemotePlaybackLike extends EventTarget {
  state: string
  prompt(): Promise<void>
  watchAvailability(callback: (available: boolean) => void): Promise<number>
  cancelWatchAvailability(id?: number): Promise<void>
}

const remoteOf = (target: CastTarget): RemotePlaybackLike | undefined =>
  (target.element as { remote?: RemotePlaybackLike } | undefined)?.remote

/** Errors that mean this API cannot play the media: try another backend. */
const CANNOT_PLAY = new Set(['NotSupportedError', 'InvalidStateError'])

/** Creates the Remote Playback backend. */
export const createRemotePlaybackBackend = (): CastBackend => ({
  id: 'remote',
  watch(target, hooks: BackendHooks) {
    const remote = remoteOf(target)
    if (!remote) {
      hooks.onAvailability('no')
      return () => undefined
    }
    let watchId: number | undefined
    remote
      .watchAvailability((available) =>
        hooks.onAvailability(available ? 'yes' : 'no')
      )
      .then((id) => {
        watchId = id
      })
      .catch(() => hooks.onAvailability('no'))
    const onConnecting = () => hooks.onConnecting()
    const onConnect = () => hooks.onConnected(undefined)
    const onDisconnect = () => hooks.onDisconnected()
    remote.addEventListener('connecting', onConnecting)
    remote.addEventListener('connect', onConnect)
    remote.addEventListener('disconnect', onDisconnect)
    return () => {
      remote.removeEventListener('connecting', onConnecting)
      remote.removeEventListener('connect', onConnect)
      remote.removeEventListener('disconnect', onDisconnect)
      remote.cancelWatchAvailability(watchId).catch(() => undefined)
    }
  },
  async start(target) {
    const remote = remoteOf(target)
    if (!remote) throw new Error('Remote Playback is not available')
    try {
      await remote.prompt()
    } catch (error) {
      if (error instanceof Error && CANNOT_PLAY.has(error.name)) throw error
      // Picker dismissed or no device chosen: nothing to do.
    }
    return undefined
  },
})
