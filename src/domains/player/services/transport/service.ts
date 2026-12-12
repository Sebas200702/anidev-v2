/**
 * In-process transport used while the player runs without party mode.
 *
 * @module domains/player/services/transport/service
 */
import type { PlayerCommand } from '@player/types'
import type { QueueTransport } from './types'

/** Applies every sent command synchronously; there are no remote peers. */
export class LocalTransport implements QueueTransport {
  /** @param apply - Callback that applies a command to the store. */
  constructor(private readonly apply: (command: PlayerCommand) => void) {}

  send(command: PlayerCommand): void {
    this.apply(command)
  }

  onRemote(_callback: (command: PlayerCommand) => void): () => void {
    return () => {}
  }
}
