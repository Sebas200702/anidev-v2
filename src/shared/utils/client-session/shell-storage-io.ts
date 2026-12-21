/**
 * Raw `localStorage` access for the cached client shell (never throws).
 *
 * @module shared/utils/client-session/shell-storage-io
 */

export const SHELL_STORAGE_KEY = 'anidev:shell:v1'

export const readStorageRaw = (): unknown => {
  try {
    if (typeof window === 'undefined') return null
    const raw = window.localStorage.getItem(SHELL_STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const writeStorageValue = (value: unknown): void => {
  try {
    if (typeof window === 'undefined') return
    if (value === null) {
      window.localStorage.removeItem(SHELL_STORAGE_KEY)
    } else {
      window.localStorage.setItem(SHELL_STORAGE_KEY, JSON.stringify(value))
    }
  } catch {
    // Storage may be unavailable (private mode, quota exceeded).
  }
}
