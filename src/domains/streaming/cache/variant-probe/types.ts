/**
 * Types for the variant probe cache.
 *
 * @module domains/streaming/cache/variant-probe/types
 */
import { z } from 'zod'
import { VARIANT_PROBE_MAX_HEIGHTS } from './constants'

/**
 * Stored value: the origin+path the probe started from plus the heights that
 * answered. Heights, not URLs: siblings are rebuilt from the live URL, so
 * rotating query tokens never go stale.
 */
export const variantProbeEntrySchema = z.object({
  /** Origin + pathname of the probed playlist; a mismatch invalidates it. */
  base: z.string().min(1),
  /** Sibling heights that answered the probe (empty when none did). */
  heights: z.array(z.number().int().positive()).max(VARIANT_PROBE_MAX_HEIGHTS),
})

/** Stored value of {@linkcode variantProbeEntrySchema}. */
export type VariantProbeEntry = z.infer<typeof variantProbeEntrySchema>
