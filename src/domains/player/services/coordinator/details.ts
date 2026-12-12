/**
 * Extracts the engine details the store mirrors.
 *
 * @module domains/player/services/coordinator/details
 */
import type { EngineSnapshot, PlaybackDetails } from '@player/types'

/** Speeds, quality and captions of `snapshot` (undefined fields dropped). */
export const pickDetails = ({
  rates,
  qualityHeight,
  captions,
}: EngineSnapshot): PlaybackDetails => ({
  ...(rates && { rates }),
  ...(qualityHeight && { qualityHeight }),
  ...(captions && { captions }),
})
