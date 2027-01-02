/**
 * When the TV session ends: not because the page that started it left.
 *
 * @module domains/player/components/cast-tv/session
 * @remarks
 * By default the Cast SDK closes the receiver once its last sender
 * disconnects, as closing the tab does. "Stop casting" ends the session
 * through the device and never asks here.
 */
import type { TvReporter } from './report'
import type { CastReceiver } from './sdk-types'

/** Nothing on screen that is worth staying for. */
const IDLE_STATES = ['idle', 'error']

/** @returns Closes the receiver, saying why. */
export const bindSession = (
  { CastReceiverContext, events, system }: CastReceiver['framework'],
  reporter: TvReporter,
  state: () => string,
  page: Pick<Window, 'addEventListener'> = window
) => {
  const context = CastReceiverContext.getInstance()
  const stop = (reason: string) => {
    reporter.closed(reason)
    context.stop()
  }
  context.setLastSenderDisconnectedHandler?.(() => {
    if (IDLE_STATES.includes(state())) stop('sender-left')
  })
  context.addEventListener(system.EventType.SENDER_DISCONNECTED, (event) => {
    if (context.getSenders().length === 0)
      reporter.report('sender-left', event?.reason)
  })
  context
    .getPlayerManager()
    .addEventListener(events.EventType.ERROR, (event) =>
      reporter.report('media-error', String(event?.detailedErrorCode ?? ''))
    )
  // The SDK (its idle limits) or the device ("Stop casting", another app).
  const onClose = () => reporter.closed('system')
  context.addEventListener(system.EventType.SHUTDOWN, onClose)
  page.addEventListener('pagehide', onClose)
  reporter.started()
  return stop
}
