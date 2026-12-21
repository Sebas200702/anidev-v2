/**
 * Glue between the Vision LLM step and the grounded disambiguation (S24).
 *
 * @module domains/search/services/image-search/grounded-overlay
 */

import type { QueryHashPair } from '@search/repositories/image-hash'
import type { EntryResolution } from './entry-resolve'
import {
  type GroundedOutcome,
  groundedStep,
  needsGrounding,
} from './grounded-step'
import { type LayerEnv, settle } from './layers'
import type { ImageInput } from './types'

/** Hash variants of the query, none for low-information images (S24). */
export function queryHashPairs(hashes: LayerEnv['hashes']): QueryHashPair[] {
  return hashes && !hashes.lowInformation
    ? hashes.variants.map(({ phash, dhash }) => ({ phash, dhash }))
    : []
}

/**
 * Grounded call inside the budget (only after a confident open answer, S8:
 * no paid call that is not worth it); its failure keeps `entries` (S24).
 */
export async function groundedOverlay(
  env: LayerEnv,
  entries: EntryResolution,
  small: ImageInput,
  signal: AbortSignal,
  llmConfident: boolean
): Promise<GroundedOutcome> {
  const { grounded } = env.providers
  const keep = { resolution: entries, degraded: false }
  if (!(grounded && llmConfident && small.bytes && needsGrounding(entries))) {
    return keep
  }
  const query = {
    mimeType: small.mimeType ?? 'image/jpeg',
    base64: Buffer.from(small.bytes).toString('base64'),
  }
  const out = await settle(env, () =>
    groundedStep(entries, query, grounded, env.deadline, signal)
  )
  return out ?? { resolution: entries, degraded: true }
}
