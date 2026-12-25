import { beforeEach, describe, expect, it, vi } from 'vitest'
import { dismissChangeToasts, toastChange } from '@settings/utils/change-toast'

const m = await vi.hoisted(async () =>
  (
    await import('@settings/__tests__/support/feedback-mocks')
  ).createFeedbackMocks()
)
vi.mock('@components/toaster', () => m)

beforeEach(() => {
  vi.clearAllMocks()
  dismissChangeToasts()
})

describe('dismissChangeToasts', () => {
  it('closes every change toast that was shown', () => {
    toastChange({ id: 'a', title: 'Saved' })
    toastChange({ id: 'b', title: 'Saved' })
    dismissChangeToasts()
    expect(m.dismissToast.mock.calls).toEqual([['a'], ['b']])
  })
})
