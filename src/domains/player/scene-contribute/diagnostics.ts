/**
 * DEV-only diagnostics of the contributor: staged `console.debug` lines and a
 * state snapshot on `window.__sceneContribute`. No-ops outside DEV.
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
  if (!isDev()) return
  state.stage = stage
  state.log = [...state.log.slice(-39), `${stage} ${safe(detail)}`]
  // biome-ignore lint/suspicious/noConsole: DEV-only client diagnostics (guarded by isDev above)
  console.debug('[scene-contribute]', stage, detail ?? '')
}

/** Increments a sample counter (DEV only). */
export const count = (key: keyof SampleCounters): void => {
  if (isDev()) state.samples[key]++
}

/** Counts a built or sent batch (DEV only). */
export const countBatch = (kind: 'built' | 'sent'): void => {
  if (!isDev()) return
  if (kind === 'built') state.batchesBuilt++
  else state.batchesSent++
}

/** Merges fields into the snapshot (DEV only). */
export const patch = (fields: Partial<ContributeSnapshot>): void => {
  if (isDev()) Object.assign(state, fields)
}

/** Records a swallowed error (DEV only). */
export const noteError = (where: string, error: unknown): void => {
  if (!isDev()) return
  state.lastError = `${where}: ${error instanceof Error ? error.message : String(error)}`
  note(`error:${where}`, error)
}

/** Starts a fresh snapshot for a new target and installs the DEV hook. */
export const resetDiagnostics = (): void => {
  if (!isDev()) return
  state = fresh()
  if (typeof window === 'undefined') return
  ;(window as unknown as Record<string, unknown>).__sceneContribute = {
    snapshot: (): ContributeSnapshot => JSON.parse(JSON.stringify(state)),
  }
}

const safe = (v: unknown): string => {
  try {
    return typeof v === 'string' ? v : (JSON.stringify(v) ?? '')
  } catch {
    return String(v)
  }
}
