import { afterEach, describe, expect, it, vi } from 'vitest'
import { initShareButtons } from '@components/share-button/script'

type Listener = () => unknown

const createButton = (dataset: Record<string, string>, withStatus = true) => {
  const listeners = new Map<string, Listener>()
  const status = { textContent: 'stale' }
  const writes: string[] = []
  Object.defineProperty(status, 'textContent', {
    get: () => writes[writes.length - 1] ?? 'stale',
    set: (value: string) => void writes.push(value),
  })
  const button = {
    dataset,
    parentElement: {
      querySelector: (selector: string) =>
        withStatus && selector === '[data-share-status]' ? status : null,
    },
    addEventListener: (type: string, listener: Listener) =>
      void listeners.set(type, listener),
    removeEventListener: (type: string, listener: Listener) => {
      if (listeners.get(type) === listener) listeners.delete(type)
    },
  }
  return { button, listeners, writes }
}

const stubDocument = (buttons: unknown[]) =>
  vi.stubGlobal('document', {
    querySelectorAll: (selector: string) =>
      selector === '[data-share-button]' ? buttons : [],
  })

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('initShareButtons', () => {
  it('shares the data attributes through navigator.share and stays silent', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { share, clipboard: undefined })
    const { button, listeners, writes } = createButton({
      url: 'https://example.com/a',
      title: 'Anime',
      text: 'Watch it',
    })
    stubDocument([button])

    initShareButtons()
    await listeners.get('click')?.()

    expect(share).toHaveBeenCalledWith({
      url: 'https://example.com/a',
      title: 'Anime',
      text: 'Watch it',
    })
    expect(writes).toEqual(['', ''])
  })

  it('copies the link when navigator.share is missing and announces it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const { button, listeners, writes } = createButton({
      url: 'https://example.com/b',
    })
    stubDocument([button])

    initShareButtons()
    await listeners.get('click')?.()

    expect(writeText).toHaveBeenCalledWith('https://example.com/b')
    expect(writes).toEqual(['', 'Link copied'])
  })

  it('announces a failure when neither share nor clipboard exist', async () => {
    vi.stubGlobal('navigator', {})
    const { button, listeners, writes } = createButton({})
    stubDocument([button])

    initShareButtons()
    await listeners.get('click')?.()

    expect(writes).toEqual(['', 'Could not share this link'])
  })

  it('does not throw when the status region is absent', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const { button, listeners, writes } = createButton(
      { url: 'https://example.com/c' },
      false
    )
    stubDocument([button])

    initShareButtons()
    await listeners.get('click')?.()

    expect(writeText).toHaveBeenCalledOnce()
    expect(writes).toEqual([])
  })

  it('removes every listener when the disposer runs', () => {
    vi.stubGlobal('navigator', {})
    const first = createButton({})
    const second = createButton({})
    stubDocument([first.button, second.button])

    const dispose = initShareButtons()
    expect(first.listeners.size).toBe(1)
    expect(second.listeners.size).toBe(1)
    dispose()

    expect(first.listeners.size).toBe(0)
    expect(second.listeners.size).toBe(0)
  })
})
