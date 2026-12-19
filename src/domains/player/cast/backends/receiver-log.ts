/**
 * Copies the receiver's media messages into the on-screen cast log.
 *
 * @module domains/player/cast/backends/receiver-log
 * @remarks
 * The receiver reports why it refused or stopped the media (with a
 * `detailedErrorCode`) only in these raw messages.
 */
import { castLog, isCastDebugOn } from './debug-log'
import type { CastGlobals } from './sdk-types'

type Session = ReturnType<
  ReturnType<
    CastGlobals['cast']['framework']['CastContext']['getInstance']
  >['getCurrentSession']
>

/** Namespace of the receiver's media messages (errors carry their code). */
const MEDIA_NAMESPACE = 'urn:x-cast:com.google.cast.media'

/** Logs the receiver's media messages, minus the repetitive bits. */
const logReceiverMessage = (_namespace: string, raw: string) => {
  try {
    const message = JSON.parse(raw) as {
      type?: string
      status?: Array<Record<string, unknown>>
    }
    if (message.type !== 'MEDIA_STATUS') {
      castLog('receiver', message)
      return
    }
    for (const status of message.status ?? [])
      castLog('receiver status', {
        playerState: status.playerState,
        idleReason: status.idleReason,
        currentTime: status.currentTime,
        extendedStatus: status.extendedStatus,
        duration: (status.media as { duration?: number } | undefined)?.duration,
      })
  } catch {
    castLog('receiver raw', raw)
  }
}

/** Listens to the receiver of one session at a time while the log is on. */
export const createReceiverLog = () => {
  let listening: Session = null
  return {
    attach(session: Session) {
      if (!isCastDebugOn() || !session || listening === session) return
      listening?.removeMessageListener?.(MEDIA_NAMESPACE, logReceiverMessage)
      session.addMessageListener?.(MEDIA_NAMESPACE, logReceiverMessage)
      listening = session
    },
    detach() {
      listening?.removeMessageListener?.(MEDIA_NAMESPACE, logReceiverMessage)
      listening = null
    },
  }
}
