/**
 * Asks again for a source that failed, so the TV keeps loading before it ever
 * shows an error.
 *
 * @module domains/player/components/cast-tv/retry
 */
import type {
  CastReceiver,
  LoadRequest,
  MediaStatusMessage,
  PlayerManager,
} from './sdk-types'

const DELAYS_S = [1, 2, 4, 8, 15, 30]

interface Deps {
  load(request: LoadRequest): void
  isPlaying(): boolean
}

export const createRetry = ({ load, isPlaying }: Deps) => {
  let kept: LoadRequest | undefined
  let position = 0
  let tries = 0
  let timer: ReturnType<typeof setTimeout> | undefined
  const stop = () => {
    clearTimeout(timer)
    timer = undefined
  }
  // What the TV opened itself has other sources to try: it gives up sooner.
  const limit = () => (kept?.customData?.isSolo ? 2 : DELAYS_S.length)
  const isLeft = () => !!kept && tries < limit()
  return {
    isLeft,
    isRetry: (request: LoadRequest) => !!request.customData?.isRetry,
    /** The load of the sender: what to ask for again. */
    keep(request: LoadRequest) {
      stop()
      kept = request
      position = request.currentTime ?? 0
      tries = 0
    },
    at(seconds: number) {
      if (seconds > 0) position = seconds
    },
    /** It plays: a later failure gets every attempt again. */
    ok() {
      stop()
      tries = 0
    },
    /** @returns whether it will be asked for again. */
    fail() {
      if (timer) return true
      if (!isLeft()) return false
      const request = kept as LoadRequest
      timer = setTimeout(
        () => {
          timer = undefined
          if (isPlaying()) return
          load({
            ...request,
            currentTime: position,
            autoplay: true,
            customData: { ...request.customData, isRetry: true },
          })
        },
        (DELAYS_S[tries] as number) * 1000
      )
      tries += 1
      return true
    },
  }
}

/** Retries the player of the receiver; `undefined` says it plays again. */
export const bindRetry = (
  { events, messages }: CastReceiver['framework'],
  player: PlayerManager,
  onChange: (isRetrying: boolean | undefined) => void
) => {
  const retry = createRetry({
    load: (request) => void player.load(request),
    isPlaying: () => player.getPlayerState() === 'PLAYING',
  })
  player.addEventListener(events.EventType.PLAYING, () => {
    retry.ok()
    onChange(undefined)
  })
  player.addEventListener(events.EventType.ERROR, () => onChange(retry.fail()))
  // While it retries, the senders are not told of the failure.
  player.setMessageInterceptor<MediaStatusMessage>(
    messages.MessageType.MEDIA_STATUS,
    (status) =>
      status.idleReason === 'ERROR' && retry.isLeft()
        ? { ...status, playerState: 'BUFFERING', idleReason: undefined }
        : status
  )
  return retry
}
