// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { confirmAction } from '@components/confirm'
import { dismissToast, toast } from '@components/toaster'
import { run } from '@news/components/review-form/actions'
import { send } from '@news/components/review-form/send'

vi.mock('@components/confirm', () => ({ confirmAction: vi.fn() }))
vi.mock('@components/toaster', () => ({
  toast: vi.fn(),
  dismissToast: vi.fn(),
  toastAfterReload: vi.fn(),
}))
vi.mock('@news/components/review-form/send', () => ({ send: vi.fn() }))

describe('review actions', () => {
  beforeEach(() => vi.clearAllMocks())

  it('sends the confirmation of a save with warnings', async () => {
    vi.mocked(send)
      .mockResolvedValueOnce({
        ok: false,
        status: 409,
        reason: 'confirm-warnings',
        warnings: 1,
      })
      .mockResolvedValueOnce({ ok: false, status: 500 })
    vi.mocked(confirmAction).mockResolvedValue('confirm')
    const form = document.createElement('form')

    await run(form, 'save', form, false)
    expect(vi.mocked(send).mock.calls[1]?.[2]).toMatchObject({
      confirmWarnings: true,
    })
  })

  it('stays silent when the editor declines an overwrite', async () => {
    vi.mocked(send).mockResolvedValue({
      ok: false,
      status: 409,
      reason: 'confirm-overwrite',
      message: 'A person edited this text.',
    })
    vi.mocked(confirmAction).mockResolvedValue(null)
    const form = document.createElement('form')

    expect(await run(form, 'rewrite', form, false)).toBe(false)
    expect(send).toHaveBeenCalledTimes(1)
    expect(dismissToast).toHaveBeenCalledWith('review')
    expect(toast).not.toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'error' })
    )
  })
})
