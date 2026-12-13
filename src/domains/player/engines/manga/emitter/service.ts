/**
 * Minimal event hub shared by the engine's subscribers.
 *
 * @module domains/player/engines/manga/emitter/service
 */
import type { EngineEvent } from '@player/types'

/** Fans {@link EngineEvent}s out to subscribed listeners. */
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
