/**
 * Stale-chunk reload recovery after deployments.
 *
 * @module shared/utils/chunk-reload
 * @remarks
 * After a new deploy, open tabs can still reference hashed JS/CSS chunks from
 * the previous build. When a dynamic import or Vite preload fails, this module
 * reloads the document once (guarded by a sessionStorage cooldown so a broken
 * asset never causes an infinite reload loop).
 */

import { isChunkLoadError } from './chunk-load-error'

export { isChunkLoadError }

/** Session storage key storing the timestamp of the last automatic reload. */
export const CHUNK_RELOAD_STORAGE_KEY = 'anidev:chunk-reload'

/** Minimum time between automatic chunk-error reloads (15 seconds). */
export const CHUNK_RELOAD_COOLDOWN_MS = 15_000

export interface TryChunkReloadDeps {
  storage?: Pick<Storage, 'getItem' | 'setItem'>
  reload?: () => void
  now?: () => number
}

type ReloadStorage = Pick<Storage, 'getItem' | 'setItem'>

/** The injected or session storage; `undefined` when blocked or absent. */
const resolveStorage = (
  deps?: TryChunkReloadDeps
): ReloadStorage | undefined => {
  try {
    if (deps?.storage) return deps.storage
    return typeof window === 'undefined' ? undefined : window.sessionStorage
  } catch {
    return undefined
  }
}

/** A chunk-error reload already happened within the cooldown. */
const isCoolingDown = (
  storage: ReloadStorage,
  currentTime: number
): boolean => {
  try {
    const last = storage.getItem(CHUNK_RELOAD_STORAGE_KEY)
    if (last === null || last === '') return false
    const lastTime = Number(last)
    return (
      Number.isFinite(lastTime) &&
      currentTime >= lastTime &&
      currentTime - lastTime < CHUNK_RELOAD_COOLDOWN_MS
    )
  } catch {
    // Blocked storage (e.g. private browsing / sandboxed iframe): proceed.
    return false
  }
}

const recordReload = (storage: ReloadStorage, currentTime: number): void => {
  try {
    storage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(currentTime))
  } catch {
    // Ignore write failures; still attempt the reload.
  }
}

/**
 * Triggers a page reload unless another chunk-error reload happened within
 * {@link CHUNK_RELOAD_COOLDOWN_MS}. Returns `true` if a reload was initiated.
 */
export function tryChunkReload(deps?: TryChunkReloadDeps): boolean {
  if (!deps?.reload && typeof window === 'undefined') return false

  const now = deps?.now ?? Date.now
  const reload = deps?.reload ?? (() => window.location.reload())
  const currentTime = now()
  const storage = resolveStorage(deps)

  if (storage) {
    if (isCoolingDown(storage, currentTime)) return false
    recordReload(storage, currentTime)
  }

  reload()
  return true
}

export interface InstallChunkReloadGuardDeps {
  target?: Pick<Window, 'addEventListener' | 'removeEventListener'>
  onReload?: () => boolean
}

/**
 * Attaches global `vite:preloadError` and `unhandledrejection` listeners that
 * reload the page on stale-chunk load failures. Returns a cleanup function.
 */
export function installChunkReloadGuard(
  deps?: InstallChunkReloadGuardDeps
): () => void {
  const target =
    deps?.target ?? (typeof window !== 'undefined' ? window : undefined)
  if (!target) return () => undefined

  const onReload = deps?.onReload ?? tryChunkReload

  const handlePreloadError = (event: Event) => {
    if (onReload()) event.preventDefault()
  }

  const handleUnhandledRejection = (event: Event) => {
    const reason = (event as PromiseRejectionEvent).reason
    if (isChunkLoadError(reason) && onReload()) {
      event.preventDefault()
    }
  }

  target.addEventListener('vite:preloadError', handlePreloadError)
  target.addEventListener('unhandledrejection', handleUnhandledRejection)

  return () => {
    target.removeEventListener('vite:preloadError', handlePreloadError)
    target.removeEventListener('unhandledrejection', handleUnhandledRejection)
  }
}
