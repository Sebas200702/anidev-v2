import { beforeEach, describe, expect, it, vi } from 'vitest'
import { confirmAction } from '@components/confirm'
import { dismissToast, toast } from '@components/toaster'
import { run } from '@news/components/review-screen/actions'
import { send } from '@news/components/review-screen/send'

// happy-dom cannot resolve `astro:transitions/client`: install its document on
// the node environment instead.
const navigate = vi.hoisted(() => {
  const { Window } = require('happy-dom')
  vi.stubGlobal('document', new Window().document)
  return vi.fn()
})
vi.mock('astro:transitions/client', () => ({ navigate }))
vi.mock('@components/confirm', () => ({ confirmAction: vi.fn() }))
vi.mock('@components/toaster', () => ({
  toast: vi.fn(),
  dismissToast: vi.fn(),
}))
vi.mock('@news/components/review-screen/send', () => ({ send: vi.fn() }))

const ok = { ok: true, status: 200, version: 'v2' }
const base = '/api/news/review/articles/7'

const screen = (data: Record<string, string> = {}) => {
  const form = document.createElement('form')
  Object.assign(form.dataset, {
    article: '7',
    version: 'v1',
    shown: 'abc',
    next: '6',
    warnings: '0',
    doubts: '0',
    ...data,
  })
  form.innerHTML = '<h2 data-field="title">A title</h2>'
  return form
}

describe('review actions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(confirmAction).mockResolvedValue('confirm')
    vi.mocked(send).mockResolvedValue(ok)
  })

  it('publishes what was shown and opens the next one', async () => {
    const form = screen({ doubts: '2', warnings: '1' })

    await run(form, 'publish', form, false)

    expect(confirmAction).toHaveBeenCalledWith(
      expect.objectContaining({
        body: '2 doubts are still open. Publishing says you checked them.',
      })
    )
    expect(send).toHaveBeenCalledWith('POST', `${base}/publish`, {
      version: 'v1',
      shown: 'abc',
      confirmWarnings: true,
    })
    expect(navigate).toHaveBeenCalledWith('/news/review/6')
  })

  it('discards without asking and offers a real undo', async () => {
    const form = screen({ next: '' })

    await run(form, 'discard', form, false)

    expect(confirmAction).not.toHaveBeenCalled()
    expect(navigate).toHaveBeenCalledWith('/news/review')
    const shown = vi.mocked(toast).mock.calls.at(-1)?.[0]
    expect(shown).toMatchObject({ title: 'Discarded', detail: 'A title' })
    await shown?.action?.run()
    expect(send).toHaveBeenLastCalledWith('POST', `${base}/restore`, {
      version: 'v2',
    })
    expect(navigate).toHaveBeenLastCalledWith('/news/review/7')
  })

  it('undoes an unpublish by publishing the same again', async () => {
    const form = screen()

    await run(form, 'unpublish', form, false)
    await vi.mocked(toast).mock.calls.at(-1)?.[0].action?.run()

    expect(send).toHaveBeenLastCalledWith('POST', `${base}/publish`, {
      version: 'v2',
      shown: 'abc',
      confirmWarnings: true,
    })
  })

  it('asks before a rewrite replaces unsaved text', async () => {
    vi.mocked(confirmAction).mockResolvedValue(null)
    const form = screen()

    expect(await run(form, 'rewrite', form, true)).toBe(false)
    expect(send).not.toHaveBeenCalled()
  })

  it('sends the confirmation of a save with warnings', async () => {
    vi.mocked(send)
      .mockResolvedValueOnce({
        ok: false,
        status: 409,
        reason: 'confirm-warnings',
        warnings: 1,
      })
      .mockResolvedValueOnce({ ok: false, status: 500 })
    const form = screen()

    await run(form, 'save', form, true)

    expect(vi.mocked(send).mock.calls[1]?.[2]).toMatchObject({
      confirmWarnings: true,
    })
    expect(navigate).not.toHaveBeenCalled()
  })

  it('stays silent when the editor declines an overwrite', async () => {
    vi.mocked(send).mockResolvedValue({
      ok: false,
      status: 409,
      reason: 'confirm-overwrite',
    })
    vi.mocked(confirmAction).mockResolvedValue(null)
    const form = screen()

    expect(await run(form, 'rewrite', form, false)).toBe(false)
    expect(send).toHaveBeenCalledTimes(1)
    expect(dismissToast).toHaveBeenCalledWith('review')
    expect(toast).not.toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'error' })
    )
  })

  it('asks once, with the open alerts, and says yes to them', async () => {
    vi.mocked(send)
      .mockResolvedValueOnce({
        ok: false,
        status: 409,
        reason: 'confirm-alerts',
        alerts: ['Check the date', 'A source page is gone'],
        digest: 'd'.repeat(64),
      })
      .mockResolvedValueOnce(ok)
    const form = screen({ blocking: '1' })

    await run(form, 'publish', form, false)

    expect(confirmAction).toHaveBeenCalledTimes(1)
    expect(confirmAction).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Publish with 2 open alerts?',
        body: '• Check the date\n• A source page is gone',
      })
    )
    expect(vi.mocked(send).mock.calls[1]?.[2]).toMatchObject({
      acknowledged: 'd'.repeat(64),
    })
  })
})
