/**
 * Minimal typed event emitter.
 *
 * @module domains/player/engines/youtube/emitter
 */
import type { EngineEvent } from '@player/types'

/** Listener set with subscribe/emit; subscribe returns the unsubscribe. */
export class EngineEmitter {
  private readonly listeners = new Set<(event: EngineEvent) => void>()

  subscribe(listener: (event: EngineEvent) => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  emit(event: EngineEvent): void {
    for (const listener of this.listeners) listener(event)
  }

  clear(): void {
    this.listeners.clear()
  }
}
