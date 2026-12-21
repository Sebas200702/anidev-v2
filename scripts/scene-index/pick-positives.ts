/**
 * Seeded positive query slots of the pilot manifest.
 *
 * @module scripts/scene-index/pick-positives
 */
import { SEED } from './config'
import { rng, tFraction } from './rng'
import type { PilotAnime, PositiveSlot } from './types'

/** `perAnime` slots per full anime, spread over its picked episodes. */
export const positiveSlots = (
  full: PilotAnime[],
  perAnime: number
): PositiveSlot[] =>
  full.flatMap((a) => {
    const next = rng(SEED, `pos:${a.malId}`)
    return Array.from({ length: perAnime }, (_, i) => ({
      malId: a.malId,
      episode:
        a.episodes[
          (i + Math.floor(next() * a.episodes.length)) % a.episodes.length
        ],
      tFrac: tFraction(next),
    }))
  })
