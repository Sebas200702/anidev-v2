/**
 * Which engine of a kind owns the TV: the one in the controller's source slot.
 *
 * @module domains/player/cast/engine/slot
 * @remarks
 * A warm engine (gapless or crossfade look-ahead) is built and loaded while
 * another one still owns the session. Held, it neither takes the slot nor
 * talks to the TV; `publish()` (the coordinator promoting it) claims the slot.
 */
import type { CastController } from '@player/cast/controller'
import type { MediaEngine } from '@player/types'

/** Warm-gate hooks some engines (music) expose to the coordinator. */
interface Warmable {
  hold?(): void
  publish?(): void
}

/** Slot ownership of one decorated engine. */
export interface EngineSlot {
  /** `true` while this engine preloads and must stay off the TV. */
  readonly isHeld: boolean
  /** `true` when this engine is the active one for the TV. */
  owns(): boolean
  /** Takes the slot (the engine plays now). */
  claim(): void
  /** `hold`/`publish` to spread on the decorator (none for plain engines). */
  warmMembers(onPublish: () => void): Partial<MediaEngine> & Warmable
}

/** Binds `engine`'s source without taking an occupied slot. */
export const createEngineSlot = (
  engine: MediaEngine,
  controller: CastController,
  source: () => ReturnType<NonNullable<MediaEngine['castTarget']>>
): EngineSlot => {
  const warmable = engine as Warmable
  let isHeld = false
  controller.bind(engine.kind, source, { keep: true })
  const claim = () => controller.bind(engine.kind, source)
  return {
    get isHeld() {
      return isHeld
    },
    owns: () => !isHeld && controller.isBound(engine.kind, source),
    claim,
    warmMembers: (onPublish) =>
      warmable.hold
        ? {
            hold: () => {
              isHeld = true
              warmable.hold?.()
            },
            publish: () => {
              warmable.publish?.()
              if (!isHeld) return
              isHeld = false
              claim()
              onPublish()
            },
          }
        : {},
  }
}
