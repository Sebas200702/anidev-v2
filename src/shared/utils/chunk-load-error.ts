/**
 * Detection of browser and Vite stale-chunk load failures.
 *
 * @module shared/utils/chunk-load-error
 */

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
