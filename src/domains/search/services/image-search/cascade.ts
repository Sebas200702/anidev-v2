/**
 * Cascade ordering (S8, S12). In `auto` mode `trace.moe` goes first and a
 * confident hit returns at once. Art-like inputs (portrait, or `trace.moe`
 * not confident / failed) start the Vision LLM right away, together with
 * `AnimeTrace` only when it is enabled (`IMAGE_SEARCH_ANIMETRACE_ENABLED`);
 * a landscape image whose `trace.moe` has not answered after
 * {@link HEDGE_DELAY_MS} starts them too, and a confident `trace.moe` arriving
 * first aborts them. The paid LLM needs a configured key and
 * {@link LLM_MIN_REMAINING_MS} of budget.
 *
 * @module domains/search/services/image-search/cascade
 */

import type { LayerCandidates } from './merge'
import {
  animeTraceStep,
  type CascadeState,
  type LayerEnv,
  traceMoeStep,
} from './layers'
import { visionLlmStep } from './llm-step'
import type { ImageSearchMode } from './types'

/** Wait for `trace.moe` this long before also starting `AnimeTrace`. */
export const HEDGE_DELAY_MS = 1_500

/** Minimum remaining budget required to call the Vision LLM. */
export const LLM_MIN_REMAINING_MS = 2_500

const PRIORITY = ['trace_moe', 'animetrace', 'vision_llm']

/** Candidates ordered by layer priority. */
export function orderCandidates(candidates: LayerCandidates[]) {
  return [...candidates].sort(
    (a, b) => PRIORITY.indexOf(a.layer) - PRIORITY.indexOf(b.layer)
  )
}

/** Cascade options. */
export type CascadeOptions = {
  mode: ImageSearchMode
  hedgeDelayMs: number
  llmConfigured: boolean
  animeTraceEnabled: boolean
}

/** Creates an empty cascade state. */
export function createCascadeState(): CascadeState {
  return {
    layersTried: [],
    candidates: [],
    traceMoeMeta: null,
    detections: [],
    llmHint: null,
    clean: true,
  }
}

/** Starts the LLM (when allowed) and AnimeTrace (when enabled) together. */
function startExtras(
  env: LayerEnv,
  options: CascadeOptions,
  signal: AbortSignal
): Promise<unknown> {
  const { deadline } = env
  const runs: Promise<unknown>[] = []
  if (
    options.llmConfigured &&
    deadline.remaining() >= LLM_MIN_REMAINING_MS &&
    !deadline.expired()
  ) {
    runs.push(visionLlmStep(env, signal))
  }
  if (options.animeTraceEnabled) runs.push(animeTraceStep(env, signal))
  return Promise.all(runs)
}

/** `auto` mode: hedged `trace.moe`, then LLM / AnimeTrace as described above. */
async function runAuto(env: LayerEnv, options: CascadeOptions) {
  const { deadline, input } = env
  const ctrl = new AbortController()
  const signal = AbortSignal.any([deadline.signal(), ctrl.signal])
  const portrait =
    input.width !== undefined &&
    input.height !== undefined &&
    input.height > input.width
  if (portrait) return startExtras(env, options, signal)

  const traceP = traceMoeStep(env, deadline.signal())
  let timer: ReturnType<typeof setTimeout> | undefined
  const hedge = new Promise<'hedge'>((resolve) => {
    timer = setTimeout(() => resolve('hedge'), options.hedgeDelayMs)
  })
  const first = await Promise.race([traceP, hedge])
  clearTimeout(timer)
  if (first === true) return
  if (first === false) return startExtras(env, options, signal)

  const extrasP = startExtras(env, options, signal)
  const traceConfident = await Promise.race([traceP, extrasP.then(() => null)])
  if (traceConfident === true) {
    ctrl.abort()
    return
  }
  await Promise.all([traceP, extrasP])
}

/** Runs the cascade for `mode`, filling and returning the state. */
export async function runCascade(
  env: LayerEnv,
  options: CascadeOptions
): Promise<CascadeState> {
  const { mode } = options
  const { deadline } = env
  if (mode === 'auto') await runAuto(env, options)
  else if (mode === 'trace_moe') await traceMoeStep(env, deadline.signal())
  else if (mode === 'animetrace') await animeTraceStep(env, deadline.signal())
  else if (mode === 'vision_llm' && !deadline.expired()) {
    await visionLlmStep(env, deadline.signal())
  }
  return env.state
}
