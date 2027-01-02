/**
 * Google Cast backend: the page drives a receiver session itself.
 *
 * @module domains/player/cast/backends/google-cast
 * @remarks
 * The SDK is loaded only when the user presses the cast button. Before that
 * the backend reports `unknown`, which keeps the button visible on browsers
 * that can cast; once the SDK answers, availability follows the device scan.
 */
import { DEFAULT_RECEIVER_APP_ID } from '@player/cast/constants'
import {
  playerCastSettings,
  withSettings,
  type CastSettings,
} from '@player/cast/engine/settings'
import { buildReceiverMedia, isReceiverReachable } from '@player/cast/receiver'
import type { BackendHooks, CastBackend } from '@player/cast/types'
import type { CastTarget } from '@player/types'
import { connectCast } from './google-connect'
import { controlOf } from './google-control'
import {
  browserCastMemory,
  isSameMedia,
  joinedSession,
  type CastMemory,
} from './google-resume'
import { createSdkLoader } from './sdk-loader'
import type { CastGlobals, CastSessionLike } from './sdk-types'

/** Options of {@link createGoogleCastBackend}. */
export interface GoogleCastOptions {
  /** `true` on browsers that can run the Cast SDK (Chromium). */
  isSupported?: () => boolean
  loadSdk?: () => Promise<CastGlobals>
  origin?: () => string
  receiverAppId?: string
  /** Speed and subtitle style the first load starts with. */
  settings?: CastSettings
  /** Note that a session is open, to take it back after a reload. */
  memory?: CastMemory
}

const isChromium = () =>
  typeof navigator !== 'undefined' &&
  /Chrome|Chromium|Edg/.test(navigator.userAgent)

/** Creates the Google Cast backend. */
export const createGoogleCastBackend = (
  options: GoogleCastOptions = {}
): CastBackend => {
  const loadSdk = options.loadSdk ?? createSdkLoader()
  const isSupported = options.isSupported ?? isChromium
  const origin = options.origin ?? (() => window.location.origin)
  const appId =
    options.receiverAppId ??
    (import.meta.env?.PUBLIC_CAST_APP_ID || DEFAULT_RECEIVER_APP_ID)

  const memory = options.memory ?? browserCastMemory
  const settings = () => options.settings ?? playerCastSettings
  const receiverMedia = (target: CastTarget) => {
    const built = buildReceiverMedia(target, origin())
    return built && withSettings(built, settings())
  }

  let ready: ReturnType<typeof connectCast> | undefined
  /** A failed connection is not kept: Retry starts over. */
  const connect = (hooks: BackendHooks) =>
    (ready ??= connectCast(loadSdk, appId, hooks).catch((error) => {
      ready = undefined
      throw error
    }))

  return {
    id: 'google',
    watch(_target, hooks) {
      // A receiver outside the LAN cannot load media from localhost or HTTP.
      const canCast = isSupported() && isReceiverReachable(origin())
      hooks.onAvailability(canCast ? 'unknown' : 'no')
      return () => undefined
    },
    async resume(target, hooks) {
      const media = memory.isSet() ? receiverMedia(target) : undefined
      if (!media) return undefined
      const { globals, context } = await connect(hooks)
      const session = await joinedSession(() => context.getCurrentSession())
      if (!session) {
        memory.clear()
        return undefined
      }
      if (!isSameMedia(globals, session, media)) return undefined
      const control = controlOf(globals, session, {
        appId,
        settings: settings(),
        memory,
      })
      control.attach?.(media)
      hooks.onConnected(session.getCastDevice().friendlyName)
      return control
    },
    async start(target, hooks) {
      const media = receiverMedia(target)
      if (!media) throw new Error('The receiver cannot reach this origin')
      hooks.onConnecting()
      try {
        const { globals, context } = await connect(hooks)
        // The SDK rejects with an error code when the picker is dismissed.
        const isOpen = await context.requestSession().then(
          () => true,
          () => false
        )
        const session = isOpen ? context.getCurrentSession() : null
        if (!session) {
          hooks.onDisconnected()
          return undefined
        }
        const control = controlOf(globals, session, {
          appId,
          settings: settings(),
          memory,
        })
        try {
          await control.load(media)
        } catch (error) {
          // The TV would stay connected on an empty receiver.
          control.end()
          throw error
        }
        memory.set()
        hooks.onConnected(session.getCastDevice().friendlyName)
        return control
      } catch (error) {
        hooks.onDisconnected()
        hooks.onAvailability('no')
        throw error
      }
    },
  }
}
