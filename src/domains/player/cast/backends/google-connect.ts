/**
 * Loads the Cast SDK and points it at a receiver.
 *
 * @module domains/player/cast/backends/google-connect
 */
import type { BackendHooks } from '@player/cast/types'
import type { CastGlobals } from './sdk-types'

/** The SDK and its context, reporting availability through `hooks`. */
export const connectCast = async (
  loadSdk: () => Promise<CastGlobals>,
  appId: string,
  hooks: BackendHooks
) => {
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
