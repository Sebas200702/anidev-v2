/**
 * Overlap between two music items on two engine instances.
 *
 * @module domains/player/services/coordinator/crossfade
 * @remarks
 * The incoming track is loaded on a second engine at zero gain; once it plays
 * both gains ramp linearly (`GainNode`) over the crossfade length. At most two
 * instances of a kind exist: while an outgoing engine is still fading, no new
 * overlap starts. The caller owns the swap (`registry.adopt`) and calls
 * {@link Crossfader.retire} for the engine that faded out.
 */
import type { MediaEngine, MediaItem } from '@player/types'
import type { EngineRegistry } from '../engine-registry'

/** Collaborators of {@link createCrossfader}. */
export interface CrossfaderDeps {
  registry: EngineRegistry
  getSurface: () => HTMLElement | null
  /** Output volume the incoming engine fades up to, 0-1. */
  getVolume: () => number
}

/** The engine that is taking over, already playing. */
export interface Incoming {
  uid: string
  engine: MediaEngine
}

/** Crossfade helper bound to one registry. */
export interface Crossfader {
  /** `true` while an engine is still fading out. */
  readonly isBusy: boolean
  /**
   * Loads and starts `upcoming` on a second engine and starts both ramps.
   *
   * @returns `undefined` when the incoming engine could not start
   */
  begin(
    upcoming: MediaItem,
    outgoing: MediaEngine,
    seconds: number,
    signal: AbortSignal
  ): Promise<Incoming | undefined>
  /** Destroys `engine` once its fade-out is over. */
  retire(engine: MediaEngine, seconds: number): void
  /** Destroys every engine still fading out. */
  dispose(): void
}

/** Creates a crossfader; nothing is allocated until `begin`. */
export const createCrossfader = ({
  registry,
  getSurface,
  getVolume,
}: CrossfaderDeps): Crossfader => {
  const retiring = new Map<MediaEngine, ReturnType<typeof setTimeout>>()
  const drop = (engine: MediaEngine) => {
    clearTimeout(retiring.get(engine))
    retiring.delete(engine)
    engine.destroy()
  }

  return {
    get isBusy() {
      return retiring.size > 0
    },
    async begin(upcoming, outgoing, seconds, signal) {
      const engine = await registry.spawn(upcoming.kind).catch(() => undefined)
      if (!engine) return undefined
      try {
        const surface = getSurface()
        if (surface) engine.attach(surface)
        engine.setVolume(0)
        await engine.load(upcoming, { startAt: 0, signal })
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
        await engine.play()
      } catch {
        engine.destroy()
        return undefined
      }
      engine.fadeTo?.(getVolume(), seconds * 1000)
      outgoing.fadeTo?.(0, seconds * 1000)
      return { uid: upcoming.uid, engine }
    },
    retire(engine, seconds) {
      retiring.set(
        engine,
        setTimeout(() => drop(engine), seconds * 1000)
      )
    },
    dispose() {
      for (const engine of [...retiring.keys()]) drop(engine)
    },
  }
}
