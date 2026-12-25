/**
 * Rules of the shared toaster.
 *
 * @module shared/components/toaster/constants
 */
import type { ToastIcon, ToastInput, ToastKind } from './types'

export const MAX_TOASTS = 3
export const PLAIN_MS = 4000
export const ACTION_MS = 8000
export const AFTER_RELOAD_KEY = 'anidev:toast-after-reload'

export const KIND_ICONS: Readonly<Record<ToastKind, ToastIcon>> = {
  success: 'check',
  removed: 'trash',
  added: 'add',
  info: 'info',
  error: 'alert',
  working: 'spinner',
}

/** How long a toast stays; `null` when it does not leave by itself. */
export const getDuration = (input: ToastInput): number | null => {
  if (input.duration !== undefined) return input.duration
  if (input.kind === 'error' || input.kind === 'working') return null
  return input.action ? ACTION_MS : PLAIN_MS
}
