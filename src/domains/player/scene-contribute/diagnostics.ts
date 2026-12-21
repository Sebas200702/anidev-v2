/**
 * Diagnostics of the contributor: counters, the last few staged notes and a
 * state snapshot on `window.__sceneContribute`, also in production. Holds no
 * frame data and no URLs (signed stream URLs are stripped). `console.debug`
 * lines are DEV-only.
 *
 * @module domains/player/scene-contribute/diagnostics
 */

/** Counters of the sampling pipeline. */
export interface SampleCounters {
  seen: number
  outsideWanted: number
  dropped: number
  captured: number
  hashed: number
  lowInfo: number
  failed: number
  stale: number
}

/** Snapshot exposed to DEV tooling. */
export interface ContributeSnapshot {
  stage: string
  target?: unknown
  session?: unknown
  samples: SampleCounters
  batchesBuilt: number
  batchesSent: number
  lastStatus?: number | string
  lastError?: string
  log: string[]
}

const fresh = (): ContributeSnapshot => ({
  stage: 'idle',
  samples: {
    seen: 0,
    outsideWanted: 0,
    dropped: 0,
    captured: 0,
    hashed: 0,
    lowInfo: 0,
    failed: 0,
    stale: 0,
  },
  batchesBuilt: 0,
  batchesSent: 0,
  log: [],
})

const isDev = (): boolean => Boolean(import.meta.env?.DEV)

let state = fresh()

/** Logs a stage (`[scene-contribute] stage detail`) and records it. */
export const note = (stage: string, detail?: unknown): void => {
  state.stage = stage
  state.log = [...state.log.slice(-9), `${stage} ${safe(detail)}`]
  if (!isDev()) return
  // biome-ignore lint/suspicious/noConsole: DEV-only client diagnostics (guarded by isDev above)
  console.debug('[scene-contribute]', stage, detail ?? '')
}

/** High-frequency DEV-only line; never recorded, so it cannot evict notes. */
export const trace = (stage: string, detail?: unknown): void => {
  if (!isDev()) return
  // biome-ignore lint/suspicious/noConsole: DEV-only client diagnostics (guarded by isDev above)
  console.debug('[scene-contribute]', stage, detail ?? '')
}

/** Increments a sample counter. */
export const count = (key: keyof SampleCounters): void => {
  state.samples[key]++
}

/** Counts a built or sent batch. */
export const countBatch = (kind: 'built' | 'sent'): void => {
  if (kind === 'built') state.batchesBuilt++
  else state.batchesSent++
}

/** Merges fields into the snapshot (the target loses its URL). */
export const patch = (fields: Partial<ContributeSnapshot>): void => {
  Object.assign(
    state,
    fields.target ? { ...fields, target: bare(fields.target) } : fields
  )
}

/** Records a swallowed error . */
export const noteError = (where: string, error: unknown): void => {
  state.lastError = clip(
    `${where}: ${error instanceof Error ? `${error.name} ${error.message}` : String(error)}`
  )
  note(`error:${where}`, error instanceof Error ? error.message : error)
}

/** Starts a fresh snapshot for a new target and installs the window hook. */
export const resetDiagnostics = (): void => {
  state = fresh()
  if (typeof window === 'undefined') return
  ;(window as unknown as Record<string, unknown>).__sceneContribute = {
    snapshot: (): ContributeSnapshot => JSON.parse(JSON.stringify(state)),
  }
}

const clip = (text: string): string =>
  text.replace(/(https?:\/\/|\/api\/)\S*/g, '<url>').slice(0, 200)

/** The target without its (signed) stream URL. */
const bare = (target: unknown): unknown => {
  if (!target || typeof target !== 'object') return target
  const { url: _url, ...rest } = target as Record<string, unknown>
  return rest
}

const safe = (v: unknown): string => {
  try {
    return clip(typeof v === 'string' ? v : (JSON.stringify(v) ?? ''))
  } catch {
    return clip(String(v))
  }
}
