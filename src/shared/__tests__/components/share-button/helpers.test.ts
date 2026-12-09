import { describe, expect, it, vi } from 'vitest'
import { shareLink } from '@components/share-button/helpers'

const data = { title: 'Bebop', text: 'Watch it', url: 'https://x.test/a' }

describe('shareLink', () => {
  it('uses the native share sheet when available', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    const writeText = vi.fn()
    expect(await shareLink(data, { share, clipboard: { writeText } })).toBe(
      'shared'
    )
    expect(share).toHaveBeenCalledWith(data)
    expect(writeText).not.toHaveBeenCalled()
  })

  it('treats a dismissed share sheet as cancelled', async () => {
    const share = vi
      .fn()
      .mockRejectedValue(new DOMException('dismissed', 'AbortError'))
    expect(await shareLink(data, { share })).toBe('cancelled')
  })

  it('falls back to copying when share fails otherwise', async () => {
    const share = vi.fn().mockRejectedValue(new Error('NotAllowed'))
    const writeText = vi.fn().mockResolvedValue(undefined)
    expect(await shareLink(data, { share, clipboard: { writeText } })).toBe(
      'copied'
    )
    expect(writeText).toHaveBeenCalledWith('https://x.test/a')
  })

  it('copies the url when share is unavailable', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    expect(await shareLink(data, { clipboard: { writeText } })).toBe('copied')
  })

  it('reports failure when nothing works', async () => {
    const writeText = vi.fn().mockRejectedValue(new Error('denied'))
    expect(await shareLink(data, { clipboard: { writeText } })).toBe('failed')
    expect(await shareLink(data, {})).toBe('failed')
  })
})
