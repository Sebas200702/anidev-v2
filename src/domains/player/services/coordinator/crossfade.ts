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
import type { EngineRegistry } from '@player/services/engine-registry'
import { fitFadeSeconds } from './preload'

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
  /** How long the outgoing engine lives on; defaults to the crossfade preference. */
  overlapSeconds?: number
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
  /**
   * Loads `upcoming` on a second engine at zero gain without playing it.
   *
   * @returns `undefined` when the engine could not be prepared
   */
  prepare(
    upcoming: MediaItem,
    signal: AbortSignal
  ): Promise<MediaEngine | undefined>
  /**
   * Plays a prepared engine and ramps it up over `seconds`; the outgoing one
   * fades out only when `shouldFadeOut` (a gapless hand-over lets it end).
   */
  start(
    engine: MediaEngine,
    uid: string,
    outgoing: MediaEngine,
    seconds: number,
    shouldFadeOut: boolean
  ): Promise<Incoming | undefined>
  /** Destroys `engine` once its fade-out is over. */
  retire(engine: MediaEngine, seconds: number): void
  /** Destroys every engine still fading out. */
  dispose(): void
  /**
   * Ends a running overlap on the spot: destroys the engines still fading
   * out and jumps `keep` (the incoming one) to its target volume, so a pause
   * or skip never leaves the old track audible or the new one half faded.
   * Does nothing when no fade is running.
   */
  settle(keep?: MediaEngine): void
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
    async prepare(upcoming, signal) {
      const engine = await registry.spawn(upcoming.kind).catch(() => undefined)
      if (!engine) return undefined
      try {
        const surface = getSurface()
        if (surface) engine.attach(surface)
        // Silent and hidden while it warms; the start fades both in.
        if (engine.fadeTo) engine.fadeTo(0, 0)
        else engine.setVolume(0)
        await engine.load(upcoming, { startAt: 0, signal })
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError')
      } catch {
        engine.destroy()
        return undefined
      }
      return engine
    },
    async start(engine, uid, outgoing, seconds, shouldFadeOut) {
      try {
        await engine.play()
      } catch {
        engine.destroy()
        return undefined
      }
      const { position, duration } = outgoing.getSnapshot()
      const fade = shouldFadeOut
        ? fitFadeSeconds(seconds, position, duration)
        : seconds
      engine.fadeTo?.(getVolume(), fade * 1000)
      if (shouldFadeOut) outgoing.fadeTo?.(0, fade * 1000)
      return { uid, engine, overlapSeconds: shouldFadeOut ? fade : 1 }
    },
    async begin(upcoming, outgoing, seconds, signal) {
      const engine = await this.prepare(upcoming, signal)
      if (!engine) return undefined
      return this.start(engine, upcoming.uid, outgoing, seconds, true)
    },
    retire(engine, seconds) {
      retiring.set(
        engine,
        setTimeout(() => drop(engine), seconds * 1000)
      )
    },
    dispose() {
      for (const engine of retiring.keys()) drop(engine)
    },
    settle(keep) {
      if (retiring.size === 0) return
      this.dispose()
      if (!keep) return
      if (keep.fadeTo) keep.fadeTo(getVolume(), 0)
      else keep.setVolume(getVolume())
    },
  }
}
