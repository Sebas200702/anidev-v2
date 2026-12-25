/**
 * What the rest of the app calls.
 *
 * @module shared/components/toaster/api
 */
import { toastStore } from './instance'
import { mountToaster } from './script'
import type { ToastInput } from './types'

/**
 * Shows a toast, or replaces the one with the same `id`.
 *
 * @returns The toast id
 */
export const toast = (input: ToastInput): string => {
  const id = toastStore.show(input)
  mountToaster()
  return id
}

export const dismissToast = (id: string): void => toastStore.dismiss(id)
