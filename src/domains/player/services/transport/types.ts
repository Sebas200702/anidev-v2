/**
 * Transport contract between the command API and the queue state.
 *
 * @module domains/player/services/transport/types
 */
import type { PlayerCommand } from '@player/types'

/**
 * Carries commands to wherever they are applied.
 *
 * @remarks
 * `LocalTransport` applies them immediately. A future `PartyTransport` sends
 * them to the server and applies the confirmed echo, delivering commands from
 * other participants through `onRemote`.
 */
export interface QueueTransport {
  send(command: PlayerCommand): void
  /** Subscribes to commands coming from elsewhere; returns an unsubscribe. */
  onRemote(callback: (command: PlayerCommand) => void): () => void
}
