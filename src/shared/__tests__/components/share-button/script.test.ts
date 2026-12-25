import { afterEach, describe, expect, it, vi } from 'vitest'
import { lastToast } from '@settings/__tests__/support/feedback-mocks'
import { initShareButtons } from '@components/share-button/script'

const m = await vi.hoisted(async () =>
  (
    await import('@settings/__tests__/support/feedback-mocks')
  ).createFeedbackMocks()
)
vi.mock('@components/toaster', () => m)

type Listener = () => unknown

const createButton = (dataset: Record<string, string>) => {
  const listeners = new Map<string, Listener>()
  const button = {
    dataset,
    addEventListener: (type: string, listener: Listener) =>
      void listeners.set(type, listener),
    removeEventListener: (type: string, listener: Listener) => {
      if (listeners.get(type) === listener) listeners.delete(type)
    },
  }
  return { button, listeners }
}

const stubDocument = (buttons: unknown[]) =>
  vi.stubGlobal('document', {
    querySelectorAll: (selector: string) =>
      selector === '[data-share-button]' ? buttons : [],
  })

afterEach(() => {
  vi.unstubAllGlobals()
  vi.clearAllMocks()
})

describe('initShareButtons', () => {
  it('shares the data attributes through navigator.share and stays silent', async () => {
    const share = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { share, clipboard: undefined })
    const { button, listeners } = createButton({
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
    expect(m.toast).not.toHaveBeenCalled()
  })

  it('copies the link when navigator.share is missing and says so', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    const { button, listeners } = createButton({
      url: 'https://example.com/b',
    })
    stubDocument([button])

    initShareButtons()
    await listeners.get('click')?.()

    expect(writeText).toHaveBeenCalledWith('https://example.com/b')
    expect(lastToast(m)).toMatchObject({
      kind: 'success',
      title: 'Link copied',
    })
  })

  it('says it failed when neither share nor clipboard exist', async () => {
    vi.stubGlobal('navigator', {})
    const { button, listeners } = createButton({})
    stubDocument([button])

    initShareButtons()
    await listeners.get('click')?.()

    expect(lastToast(m)).toMatchObject({
      kind: 'error',
      title: 'Could not share this link',
    })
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
