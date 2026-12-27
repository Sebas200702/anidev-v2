/**
 * The Vision LLM step as a slot of the `auto` cascade.
 *
 * @module domains/search/services/image-search/vision-slot
 */

import type { LayerEnv } from './layers'
import { visionLlmStep } from './llm-step'

/** With no quota left the search answers as if there were no provider. */
export async function visionLlmSlot(
  env: LayerEnv,
  signal: AbortSignal
): Promise<void> {
  if (await visionLlmStep(env, signal)) return
  env.state.layersTried = env.state.layersTried.filter(
    (layer) => layer !== 'vision_llm'
  )
}
