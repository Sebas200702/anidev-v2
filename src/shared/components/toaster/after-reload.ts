/**
 * Toasts left for the next full page load.
 *
 * @module shared/components/toaster/after-reload
 */
import { AFTER_RELOAD_KEY, KIND_ICONS, MAX_TOASTS } from './constants'
import type { ToastInput } from './types'

type StoredToast = Omit<ToastInput, 'action'>

const isToast = (value: unknown): value is StoredToast => {
  const toast = value as Partial<StoredToast> | null
  return (
    typeof toast?.title === 'string' &&
    Object.hasOwn(KIND_ICONS, toast.kind ?? '')
  )
}

const read = (): StoredToast[] => {
  const raw = sessionStorage.getItem(AFTER_RELOAD_KEY)
  const value: unknown = raw ? JSON.parse(raw) : []
  return Array.isArray(value) ? value.filter(isToast) : []
}

/** Keeps a toast (without action) for the next page load. */
export const toastAfterReload = (input: StoredToast): void => {
  try {
    const next = [...read(), input].slice(-MAX_TOASTS)
    sessionStorage.setItem(AFTER_RELOAD_KEY, JSON.stringify(next))
  } catch {
    // Storage is blocked or full: the toast is lost, the action is not.
  }
}

/** Shows the stored toasts, once. */
export const flushAfterReload = (show: (input: ToastInput) => unknown) => {
  try {
    const stored = read()
    sessionStorage.removeItem(AFTER_RELOAD_KEY)
    for (const input of stored) show(input)
  } catch {
    // Unreadable storage or a damaged value: nothing to show.
  }
}
