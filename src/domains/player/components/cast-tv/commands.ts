/**
 * Does what the TV screen asks: on the player, or by asking the sender.
 *
 * @module domains/player/components/cast-tv/commands
 */
import {
  CAST_NAMESPACE,
  PROTOCOL_VERSION,
  type TvState,
} from '@player/cast/protocol'
import type { TvCommand } from '@player/cast/tv-screen'
import { scrollPage } from './reader-pages'
import type { CastReceiver } from './sdk-types'

/** The player states of the SDK, as the TV screen names them. */
export const STATES: Record<string, TvState> = {
  IDLE: 'idle',
  PLAYING: 'playing',
  PAUSED: 'paused',
  BUFFERING: 'buffering',
}

interface EndingPlayer {
  addEventListener(
    type: string,
    listener: (event?: { endedReason?: string }) => void
  ): void
}

interface CommandedPlayer {
  play(): void
  pause(): void
  seek(seconds: number): void
  getPlayerState(): string
}

export const createRun =
  (
    player: CommandedPlayer,
    send: (message: { type: string; to?: string }) => void,
    stop: () => void
  ) =>
  (command: TvCommand | undefined) => {
    if (!command) return
    if (command.type === 'seek') player.seek(command.to)
    else if (command.type === 'stop') stop()
    else if (command.type === 'scroll') {
      if (!scrollPage(command.to))
        send({
          type: 'page',
          to: command.to === 'down' ? 'next' : 'previous',
        })
    } else if (command.type !== 'toggle') {
      send(command)
      // The old one stops while the next opens.
      if (command.type === 'next' && player.getPlayerState() === 'PLAYING')
        player.pause()
    } else if (player.getPlayerState() === 'PAUSED') player.play()
    else player.pause()
  }

/** The sender is told of the end: its own reading of it is not reliable. */
export const reportEnd = (
  player: EndingPlayer,
  finished: string,
  send: (message: { type: string; to?: string }) => void
) =>
  player.addEventListener(finished, (event) => {
    if (event?.endedReason === 'END_OF_STREAM') send({ type: 'ended' })
  })

type Context = ReturnType<
  CastReceiver['framework']['CastReceiverContext']['getInstance']
>

/** Speaks to every sender, in the protocol they read. */
export const createSend = (context: Context) => (message: object) =>
  context.sendCustomMessage(CAST_NAMESPACE, undefined, {
    v: PROTOCOL_VERSION,
    ...message,
  })
