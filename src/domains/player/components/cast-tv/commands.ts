/**
 * Does what the TV screen asks: on the player, or by asking the sender.
 *
 * @module domains/player/components/cast-tv/commands
 */
import type { TvState } from '@player/cast/protocol'
import type { TvCommand } from '@player/cast/tv-screen'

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
    send: (message: object) => void,
    stop: () => void
  ) =>
  (command: TvCommand | undefined) => {
    if (!command) return
    if (command.type === 'seek') player.seek(command.to)
    else if (command.type === 'stop') stop()
    else if (command.type !== 'toggle') send(command)
    else if (player.getPlayerState() === 'PAUSED') player.play()
    else player.pause()
  }

/** The sender is told of the end: its own reading of it is not reliable. */
export const reportEnd = (
  player: EndingPlayer,
  finished: string,
  send: (message: object) => void
) =>
  player.addEventListener(finished, (event) => {
    if (event?.endedReason === 'END_OF_STREAM') send({ type: 'ended' })
  })
