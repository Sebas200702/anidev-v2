/**
 * Resolves the cascade options of one search from the dependency overrides
 * and the env flags (S8, S12, S21).
 *
 * @module domains/search/services/image-search/cascade-options
 */

import { env as appEnv } from '@config/env'
import { type CascadeOptions, HEDGE_DELAY_MS } from './cascade'
import type { ImageSearchMode } from './types'

/** Flag and timing overrides of {@link resolveCascadeOptions}. */
export type CascadeOptionOverrides = {
  /** Overrides {@link HEDGE_DELAY_MS}. */
  hedgeDelayMs?: number
  /** Overrides the `IMAGE_SEARCH_LLM_API_KEY` check. */
  llmConfigured?: boolean
  /** Overrides `IMAGE_SEARCH_ANIMETRACE_ENABLED`. */
  animeTraceEnabled?: boolean
  /** Overrides `IMAGE_SEARCH_SCENE_ENABLED`. */
  sceneEnabled?: boolean
  /** Overrides `IMAGE_SEARCH_TRACE_MOE_ENABLED`. */
  traceMoeEnabled?: boolean
}

/** Cascade options: overrides first, then the env flags. */
export function resolveCascadeOptions(
  mode: ImageSearchMode,
  overrides?: CascadeOptionOverrides
): CascadeOptions {
  return {
    mode,
    hedgeDelayMs: overrides?.hedgeDelayMs ?? HEDGE_DELAY_MS,
    llmConfigured:
      overrides?.llmConfigured ?? Boolean(appEnv.IMAGE_SEARCH_LLM_API_KEY),
    animeTraceEnabled:
      overrides?.animeTraceEnabled ??
      Boolean(appEnv.IMAGE_SEARCH_ANIMETRACE_ENABLED),
    sceneEnabled:
      overrides?.sceneEnabled ?? Boolean(appEnv.IMAGE_SEARCH_SCENE_ENABLED),
    traceMoeEnabled:
      overrides?.traceMoeEnabled ??
      appEnv.IMAGE_SEARCH_TRACE_MOE_ENABLED !== false,
  }
}
