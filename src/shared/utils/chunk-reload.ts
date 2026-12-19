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

/** Session storage key storing the timestamp of the last automatic reload. */
export const CHUNK_RELOAD_STORAGE_KEY = 'anidev:chunk-reload'

/** Minimum time between automatic chunk-error reloads (15 seconds). */
export const CHUNK_RELOAD_COOLDOWN_MS = 15_000

const CHUNK_LOAD_ERROR_PATTERNS = [
  /Failed to fetch dynamically imported module/i,
  /Importing a module script failed/i,
  /error loading dynamically imported module/i,
  /Unable to preload CSS/i,
] as const

function extractErrorMessage(error: unknown): string {
  if (typeof error === 'string') return error
  if (
    error !== null &&
    typeof error === 'object' &&
    'message' in error &&
    typeof (error as { message?: unknown }).message === 'string'
  ) {
    return (error as { message: string }).message
  }
  return ''
}

/**
 * Returns `true` when `error` matches a known browser or Vite stale-chunk
 * dynamic import / CSS preload failure.
 */
export function isChunkLoadError(error: unknown): boolean {
  const message = extractErrorMessage(error)
  if (!message) return false
  return CHUNK_LOAD_ERROR_PATTERNS.some((pattern) => pattern.test(message))
}

export interface TryChunkReloadDeps {
  storage?: Pick<Storage, 'getItem' | 'setItem'>
  reload?: () => void
  now?: () => number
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

  let storage: Pick<Storage, 'getItem' | 'setItem'> | undefined
  try {
    storage =
      deps?.storage ??
      (typeof window !== 'undefined' ? window.sessionStorage : undefined)
  } catch {
    storage = undefined
  }

  if (storage) {
    try {
      const last = storage.getItem(CHUNK_RELOAD_STORAGE_KEY)
      if (last !== null && last !== '') {
        const lastTime = Number(last)
        if (
          Number.isFinite(lastTime) &&
          currentTime >= lastTime &&
          currentTime - lastTime < CHUNK_RELOAD_COOLDOWN_MS
        ) {
          return false
        }
      }
    } catch {
      // Blocked storage (e.g. private browsing / sandboxed iframe): proceed.
    }

    try {
      storage.setItem(CHUNK_RELOAD_STORAGE_KEY, String(currentTime))
    } catch {
      // Ignore write failures; still attempt the reload.
    }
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
