/**
 * Spies for the shared toaster and confirmation.
 *
 * @module domains/settings/__tests__/support/feedback-mocks
 */
import { vi } from 'vitest'
import type { ToastInput } from '@components/toaster'

export const createFeedbackMocks = () => ({
  toast: vi.fn((_input: ToastInput) => 'id'),
  dismissToast: vi.fn(),
  toastAfterReload: vi.fn(),
  confirmAction: vi.fn(async (): Promise<string | null> => 'confirm'),
})

export type FeedbackMocks = ReturnType<typeof createFeedbackMocks>

/** The last toast asked for. */
export const lastToast = ({ toast }: FeedbackMocks): ToastInput => {
  const input = toast.mock.calls.at(-1)?.[0]
  if (!input) throw new Error('No toast')
  return input
}

/** Presses the button of the last toast. */
export const pressToast = async (mocks: FeedbackMocks) => {
  await lastToast(mocks).action?.run()
  await new Promise((resolve) => setTimeout(resolve, 0))
}
