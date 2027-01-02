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
import { pageTvDeps, withTvScreen } from '@player/cast/tv-link'
import type { BackendHooks, CastBackend } from '@player/cast/types'
import { createGoogleControl } from './google-session'
import { createSdkLoader } from './sdk-loader'
import type { CastGlobals } from './sdk-types'

/** Options of {@link createGoogleCastBackend}. */
export interface GoogleCastOptions {
  /** `true` on browsers that can run the Cast SDK (Chromium). */
  isSupported?: () => boolean
  loadSdk?: () => Promise<CastGlobals>
  origin?: () => string
  receiverAppId?: string
  /** Speed and subtitle style the first load starts with. */
  settings?: CastSettings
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

  let ready: ReturnType<typeof connect> | undefined
  const connect = async (hooks: BackendHooks) => {
    const globals = await loadSdk()
    const { framework } = globals.cast
    const context = framework.CastContext.getInstance()
    context.setOptions({
      receiverApplicationId: appId,
      autoJoinPolicy: globals.chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED,
    })
    context.addEventListener(
      framework.CastContextEventType.CAST_STATE_CHANGED,
      ({ castState }) => {
        // Back to "not connected": the TV (or the user) ended the session.
        if (castState === framework.CastState.NOT_CONNECTED)
          hooks.onDisconnected()
        hooks.onAvailability(
          castState === framework.CastState.NO_DEVICES_AVAILABLE ? 'no' : 'yes'
        )
      }
    )
    return { globals, context }
  }

  return {
    id: 'google',
    watch(_target, hooks) {
      // A receiver outside the LAN cannot load media from localhost or HTTP.
      const canCast = isSupported() && isReceiverReachable(origin())
      hooks.onAvailability(canCast ? 'unknown' : 'no')
      return () => undefined
    },
    async start(target, hooks) {
      const built = buildReceiverMedia(target, origin())
      const media =
        built && withSettings(built, options.settings ?? playerCastSettings)
      if (!media) throw new Error('The receiver cannot reach this origin')
      hooks.onConnecting()
      try {
        // A failed connection is not kept: Retry starts over.
        ready ??= connect(hooks).catch((error) => {
          ready = undefined
          throw error
        })
        const { globals, context } = await ready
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
        const base = createGoogleControl(globals)
        // The stock receiver has no AniDev screen to feed.
        const control =
          appId === DEFAULT_RECEIVER_APP_ID
            ? base
            : withTvScreen(
                base,
                session,
                pageTvDeps(options.settings ?? playerCastSettings)
              )
        try {
          await control.load(media)
        } catch (error) {
          // The TV would stay connected on an empty receiver.
          control.end()
          throw error
        }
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
