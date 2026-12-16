import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { openViewer } from '@components/image-viewer/controller'
import { initImageViewers } from '@components/image-viewer/script'

vi.mock('@components/image-viewer/controller', () => ({
  openViewer: vi.fn(),
}))

type Listener = (event: unknown) => void

class FakeElement {}

interface FakeAnchor {
  href: string
  dataset: Record<string, string | undefined>
  hidden: boolean
  rects: number
  closest: (selector: string) => unknown
  getClientRects: () => unknown[]
  querySelectorAll: () => unknown[]
}

const anchor = (
  group: string | undefined,
  href: string,
  extra: Partial<FakeAnchor> = {}
): FakeAnchor => {
  const self: FakeAnchor = {
    href,
    dataset: { viewerGroup: group, viewerTitle: `T ${href}` },
    hidden: false,
    rects: 1,
    closest: (selector) => {
      if (selector === '[hidden]') return self.hidden ? {} : null
      return group ? self : null
    },
    getClientRects: () => new Array(self.rects),
    querySelectorAll: () => [],
    ...extra,
  }
  return self
}

const listeners = new Map<string, { fn: Listener; options: unknown }>()
let anchors: FakeAnchor[] = []
let dialogs: { dataset: { imageViewer: string } }[] = []

const clickOn = async (target: unknown, init: Record<string, unknown> = {}) => {
  const event = {
    button: 0,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    defaultPrevented: false,
    target,
    preventDefault: vi.fn(),
    ...init,
  }
  listeners.get('click')?.fn(event)
  await vi.waitFor(() => undefined)
  await new Promise((resolve) => setTimeout(resolve, 0))
  return event
}

beforeEach(() => {
  anchors = []
  dialogs = [{ dataset: { imageViewer: 'g' } }]
  vi.stubGlobal('Element', FakeElement)
  vi.stubGlobal('document', {
    addEventListener: (type: string, fn: Listener, options: unknown) => {
      listeners.set(type, { fn, options })
    },
    removeEventListener: (type: string, fn: Listener) => {
      if (listeners.get(type)?.fn === fn) listeners.delete(type)
    },
    querySelectorAll: (selector: string) =>
      selector.startsWith('dialog') ? dialogs : anchors,
  })
})

afterEach(() => {
  listeners.clear()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

// Targets need to pass `instanceof Element`.
const asElement = (anchorLike: FakeAnchor) =>
  Object.assign(new FakeElement(), {
    closest: anchorLike.closest,
  })

const target = (a: FakeAnchor) => asElement(a)

describe('initImageViewers', () => {
  it('registers one capturing click listener and returns a disposer', () => {
    const dispose = initImageViewers()
    expect(listeners.get('click')?.options).toEqual({ capture: true })
    dispose()
    expect(listeners.has('click')).toBe(false)
  })

  it('replaces the previous listener when called twice', () => {
    const removeSpy = vi.spyOn(document, 'removeEventListener')
    initImageViewers()
    const first = listeners.get('click')?.fn
    initImageViewers()
    expect(removeSpy).toHaveBeenCalledWith('click', first, { capture: true })
    expect(listeners.size).toBe(1)
  })
})

describe('delegated click', () => {
  beforeEach(() => {
    initImageViewers()
  })

  it('opens the group on a plain primary click', async () => {
    const a = anchor('g', 'https://x.test/a.jpg')
    const b = anchor('g', 'https://x.test/b.jpg')
    const other = anchor('other', 'https://x.test/z.jpg')
    anchors = [a, other, b]
    const event = await clickOn(target(b))
    expect(event.preventDefault).toHaveBeenCalledOnce()
    expect(openViewer).toHaveBeenCalledOnce()
    const options = vi.mocked(openViewer).mock.calls[0]?.[0]
    expect(options?.dialog).toBe(dialogs[0])
    expect(options?.index).toBe(1)
    expect(options?.opener).toBe(b)
    expect(options?.items.map((item) => item.src)).toEqual([
      'https://x.test/a.jpg',
      'https://x.test/b.jpg',
    ])
    expect(options?.items[0]?.title).toBe('T https://x.test/a.jpg')
  })

  it('hands over the loaded thumbnail, not its blurred placeholder', async () => {
    const image = (currentSrc: string, isBlur: boolean, complete = true) => ({
      currentSrc,
      complete,
      naturalWidth: complete ? 10 : 0,
      matches: () => isBlur,
    })
    const ready = anchor('g', 'https://x.test/a.jpg', {
      querySelectorAll: () => [image('blur', true), image('a-320', false)],
    })
    const waiting = anchor('g', 'https://x.test/b.jpg', {
      querySelectorAll: () => [image('b-320', false, false)],
    })
    anchors = [ready, waiting]
    await clickOn(target(ready))
    const options = vi.mocked(openViewer).mock.calls[0]?.[0]
    expect(options?.items.map((item) => item.previewSrc)).toEqual([
      'a-320',
      undefined,
    ])
  })

  it('skips anchors that are hidden or not laid out', async () => {
    const hidden = anchor('g', 'https://x.test/h.jpg', { hidden: true })
    const flat = anchor('g', 'https://x.test/f.jpg', { rects: 0 })
    const shown = anchor('g', 'https://x.test/s.jpg')
    anchors = [hidden, flat, shown]
    await clickOn(target(shown))
    const options = vi.mocked(openViewer).mock.calls[0]?.[0]
    expect(options?.items.map((item) => item.src)).toEqual([
      'https://x.test/s.jpg',
    ])
    expect(options?.index).toBe(0)
  })

  it.each([
    ['metaKey', { metaKey: true }],
    ['ctrlKey', { ctrlKey: true }],
    ['shiftKey', { shiftKey: true }],
    ['altKey', { altKey: true }],
    ['middle button', { button: 1 }],
    ['already handled', { defaultPrevented: true }],
  ])('leaves a %s click alone', async (_name, init) => {
    const a = anchor('g', 'https://x.test/a.jpg')
    anchors = [a]
    const event = await clickOn(target(a), init)
    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(openViewer).not.toHaveBeenCalled()
  })

  it('ignores targets that are not elements', async () => {
    anchors = [anchor('g', 'https://x.test/a.jpg')]
    const event = await clickOn({})
    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(openViewer).not.toHaveBeenCalled()
  })

  it('ignores clicks outside a grouped anchor', async () => {
    const plain = anchor(undefined, 'https://x.test/a.jpg')
    const event = await clickOn(target(plain))
    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(openViewer).not.toHaveBeenCalled()
  })

  it('lets the link work when the group has no dialog', async () => {
    const a = anchor('g', 'https://x.test/a.jpg')
    anchors = [a]
    dialogs = []
    const event = await clickOn(target(a))
    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(openViewer).not.toHaveBeenCalled()
  })

  it('lets the link work when nothing in the group is rendered', async () => {
    const a = anchor('g', 'https://x.test/a.jpg', { rects: 0 })
    anchors = [a]
    const event = await clickOn(target(a))
    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(openViewer).not.toHaveBeenCalled()
  })
})
