/**
 * @module domains/media/cache/media-cache/disk-budget
 * @remarks Byte accounting and background eviction scheduling for the optimized-image disk
 * cache. The directory is scanned once (lazily) to seed an in-memory running
 * total per directory; writes only add to it. When the total exceeds the
 * budget a single background eviction runs: it rescans the directory (which
 * also corrects drift from another container sharing the volume) and evicts
 * least-recently-modified entries down to a low-water mark. All operations
 * are best-effort and never throw.
 */
import { logger } from '@utils/logger-util'
import { evictTo, scanEntries } from './disk-evict'

/** Eviction stops at this fraction of the budget to avoid evicting per write. */
const LOW_WATER_RATIO = 0.9

interface DirState {
  total: number | null
  init: Promise<void> | null
  eviction: Promise<void> | null
}

const states = new Map<string, DirState>()

const stateFor = (dir: string): DirState => {
  let state = states.get(dir)
  if (!state) {
    state = { total: null, init: null, eviction: null }
    states.set(dir, state)
  }
  return state
}

/**
 * Evicts least-recently-modified entries until the directory fits the budget,
 * then resets the tracked total to the real on-disk value.
 *
 * @param dir - Cache directory
 * @param budgetBytes - Maximum total bytes retained
 */
export const enforceDiskBudget = async (
  dir: string,
  budgetBytes: number
): Promise<void> => {
  try {
    stateFor(dir).total = await evictTo(dir, budgetBytes)
  } catch (error) {
    logger.warn({ err: error, dir }, 'Optimized disk cache eviction failed')
  }
}

/** Seeds the running total with one directory scan (deduplicated). */
export const ensureDiskTotal = async (dir: string): Promise<void> => {
  const state = stateFor(dir)
  if (state.total !== null) return
  state.init ??= scanEntries(dir)
    .then((entries) => {
      state.total ??= entries.reduce((sum, entry) => sum + entry.size, 0)
    })
    .catch(() => {
      state.total ??= 0
    })
    .finally(() => {
      state.init = null
    })
  await state.init
}

/**
 * Adds written bytes to the running total and, when over budget, starts one
 * background eviction (never awaited here; no-op while one is running).
 *
 * @param dir - Cache directory
 * @param bytes - Bytes just written (image + sidecar)
 * @param budgetBytes - Byte budget
 */
export const trackDiskWrite = (
  dir: string,
  bytes: number,
  budgetBytes: number
): void => {
  const state = stateFor(dir)
  state.total = (state.total ?? 0) + bytes
  if (state.total <= budgetBytes || state.eviction) return
  state.eviction = enforceDiskBudget(
    dir,
    Math.floor(budgetBytes * LOW_WATER_RATIO)
  ).finally(() => {
    state.eviction = null
  })
}

/** Resolves once every in-flight background eviction has finished (tests). */
export const waitForDiskEviction = async (): Promise<void> => {
  await Promise.all(
    [...states.values()].flatMap((state) =>
      state.eviction ? [state.eviction] : []
    )
  )
}

/** Forgets all tracked totals (tests). */
export const resetDiskBudgetState = (): void => {
  states.clear()
}
