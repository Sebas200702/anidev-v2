import { afterEach, describe, expect, it, vi } from 'vitest'
import { downloadItem } from '@components/image-viewer/download'

const item = {
  src: 'https://cdn.test/a.jpg',
  title: 'A',
  downloadName: 'a.jpg',
}

const stubBrowser = () => {
  const link = { click: vi.fn(), remove: vi.fn(), hidden: false } as Record<
    string,
    unknown
  >
  const append = vi.fn()
  const open = vi.fn()
  const revoke = vi.fn()
  vi.stubGlobal('document', {
    createElement: vi.fn(() => link),
    body: { append },
  })
  vi.stubGlobal('window', { open })
  vi.stubGlobal('URL', {
    createObjectURL: vi.fn(() => 'blob:x'),
    revokeObjectURL: revoke,
  })
  return { link, append, open, revoke }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('downloadItem', () => {
  it('saves the bytes through a same-origin object URL', async () => {
    vi.useFakeTimers()
    const { link, append, open, revoke } = stubBrowser()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, blob: async () => new Blob(['x']) }))
    )
    await expect(downloadItem(item)).resolves.toBe(true)
    expect(link.href).toBe('blob:x')
    expect(link.download).toBe('a.jpg')
    expect(append).toHaveBeenCalledWith(link)
    expect(link.click).toHaveBeenCalledOnce()
    expect(open).not.toHaveBeenCalled()
    vi.runAllTimers()
    expect(revoke).toHaveBeenCalledWith('blob:x')
  })

  it('opens the original in a new tab on an HTTP error', async () => {
    const { open } = stubBrowser()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: false, status: 403 }))
    )
    await expect(downloadItem(item)).resolves.toBe(false)
    expect(open).toHaveBeenCalledWith(item.src, '_blank', 'noopener')
  })

  it('opens the original when the network or CORS fails', async () => {
    const { open } = stubBrowser()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch')
      })
    )
    await expect(downloadItem(item)).resolves.toBe(false)
    expect(open).toHaveBeenCalledOnce()
  })
})
