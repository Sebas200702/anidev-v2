/**
 * Reads what a test's mocked toaster was asked to show.
 *
 * @module domains/player/__tests__/helpers/feedback
 */
import { toast, type ToastInput } from '@components/toaster'
import { vi } from 'vitest'

export const toasts = (): ToastInput[] =>
  vi.mocked(toast).mock.calls.map(([input]) => input)

export const lastToast = (): ToastInput => {
  const last = toasts().at(-1)
  if (!last) throw new Error('No toast was shown')
  return last
}

/** Presses the stub (`Undo`, `Retry`) of the last toast. */
export const pressAction = async (): Promise<void> => {
  await lastToast().action?.run()
}
