import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SCROLL_LOCK_CLASS } from '@components/image-viewer/constants'
import { openViewer } from '@components/image-viewer/controller'
import { lastToast } from '@settings/__tests__/support/feedback-mocks'
import { downloadItem } from '@components/image-viewer/download'
import { bindGestures } from '@components/image-viewer/gestures'
import { getViewerRefs } from '@components/image-viewer/refs'
import type { ViewerItem } from '@components/image-viewer/types'

vi.mock('@components/image-viewer/download', () => ({
  downloadItem: vi.fn(),
}))
vi.mock('@components/image-viewer/gestures', () => ({
  bindGestures: vi.fn(),
}))
vi.mock('@components/image-viewer/slider', () => ({
  createSlider: () => ({ drag: vi.fn(), release: vi.fn(), slide: vi.fn() }),
}))
vi.mock('@components/image-viewer/refs', () => ({
  getViewerRefs: vi.fn(),
}))

const m = await vi.hoisted(async () =>
  (
    await import('@settings/__tests__/support/feedback-mocks')
  ).createFeedbackMocks()
)
vi.mock('@components/toaster', () => m)

type Listener = (event: unknown) => void

class FakeElement {
  constructor(private readonly action?: string) {}
  closest(selector: string) {
    return selector === '[data-viewer-action]' && this.action
      ? { dataset: { viewerAction: this.action } }
      : null
  }
}

const createTarget = () => {
  const listeners = new Map<string, Set<Listener>>()
  return {
    listeners,
    addEventListener: (type: string, listener: Listener) => {
      const set = listeners.get(type) ?? new Set()
      set.add(listener)
      listeners.set(type, set)
    },
    removeEventListener: (type: string, listener: Listener) => {
      listeners.get(type)?.delete(listener)
    },
    emit(type: string, event: unknown = {}) {
      for (const listener of [...(listeners.get(type) ?? [])]) listener(event)
    },
    count: (type: string) => listeners.get(type)?.size ?? 0,
  }
}

const items: ViewerItem[] = [
  { src: 'https://x.test/a.jpg', title: 'A', downloadName: 'a.jpg' },
  { src: 'https://x.test/b.jpg', title: 'B', downloadName: 'b.jpg' },
  { src: 'https://x.test/c.jpg', title: 'C', downloadName: 'c.jpg' },
]

const setup = (list: ViewerItem[] = items, index = 0) => {
  const dialogTarget = createTarget()
  const dialog = Object.assign(dialogTarget, {
    open: false,
    showModal: vi.fn(() => {
      dialog.open = true
    }),
    close: vi.fn(() => {
      dialog.open = false
      dialogTarget.emit('close')
    }),
  })
  const image = {
    style: { transform: '' },
    alt: '',
    src: '',
    complete: false,
    naturalWidth: 0,
    offsetWidth: 100,
    offsetHeight: 100,
    onload: undefined as undefined | (() => void),
    onerror: undefined as undefined | (() => void),
    toggleAttribute: vi.fn(),
    removeAttribute: vi.fn(),
    dataset: {} as Record<string, string>,
  }
  const refs = {
    frame: { dataset: {} as Record<string, string> },
    stage: { clientWidth: 100, clientHeight: 100 },
    image,
    heading: { textContent: '' },
    counter: { textContent: '' },
    zoom: { textContent: '' },
    status: { textContent: '' },
    fallback: { href: '' },
    buttons: new Map(),
    navigation: [{ hidden: false }, { hidden: false }],
  }
  vi.mocked(getViewerRefs).mockReturnValue(refs as never)
  const opener = { focus: vi.fn() }
  openViewer({
    dialog: dialog as never,
    items: list,
    index,
    opener: opener as never,
  })
  const keydown = (key: string, init: Record<string, unknown> = {}) => {
    const event = { key, preventDefault: vi.fn(), ...init }
    dialog.emit('keydown', event)
    return event
  }
  const press = (action: string) =>
    dialog.emit('click', { target: new FakeElement(action) })
  return { dialog, refs, image, opener, keydown, press }
}

const doc = createTarget()
const win = createTarget()
const root = { classList: { add: vi.fn(), remove: vi.fn() } }

beforeEach(() => {
  vi.stubGlobal('Element', FakeElement)
  vi.stubGlobal('document', Object.assign(doc, { documentElement: root }))
  vi.stubGlobal('window', win)
  vi.mocked(bindGestures).mockReturnValue(vi.fn())
})

afterEach(() => {
  doc.listeners.clear()
  win.listeners.clear()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

describe('openViewer download', () => {
  const download = async (saved: boolean) => {
    vi.mocked(downloadItem).mockResolvedValue(saved)
    setup().press('download')
    await vi.waitFor(() => expect(m.toast).toHaveBeenCalled())
    return lastToast(m)
  }

  it('says the image was saved', async () => {
    expect(await download(true)).toMatchObject({
      kind: 'success',
      title: 'Image saved',
    })
  })

  it('does not claim it was saved when it only opened', async () => {
    expect(await download(false)).toMatchObject({
      kind: 'info',
      title: 'Image opened in a new tab',
      detail: 'Save it from there',
    })
  })
})

describe('openViewer lifecycle', () => {
  it('does nothing when the dialog is already open', () => {
    const dialog = { open: true, showModal: vi.fn() }
    openViewer({ dialog, items, index: 0, opener: {} } as never)
    expect(dialog.showModal).not.toHaveBeenCalled()
  })

  it('does nothing when the markup is incomplete', () => {
    vi.mocked(getViewerRefs).mockReturnValue(undefined)
    const dialog = { open: false, showModal: vi.fn() }
    openViewer({ dialog, items, index: 0, opener: {} } as never)
    expect(dialog.showModal).not.toHaveBeenCalled()
  })

  it('opens modally on the requested item and locks scroll', () => {
    const { dialog, refs, image } = setup(items, 1)
    expect(dialog.showModal).toHaveBeenCalledOnce()
    expect(root.classList.add).toHaveBeenCalledWith(SCROLL_LOCK_CLASS)
    expect(refs.heading.textContent).toBe('B')
    expect(refs.counter.textContent).toBe('2 / 3')
    expect(refs.fallback.href).toBe('https://x.test/b.jpg')
    expect(image.src).toBe('https://x.test/b.jpg')
    expect(image.alt).toBe('B')
    expect(refs.frame.dataset.state).toBe('loading')
    expect(refs.status.textContent).toBe('B, image 2 of 3')
  })

  it('shows navigation only for groups with several images', () => {
    expect(setup().refs.navigation.map((n) => n.hidden)).toEqual([false, false])
    expect(
      setup([items[0] as ViewerItem]).refs.navigation.map((n) => n.hidden)
    ).toEqual([true, true])
  })

  it('removes every listener, unlocks scroll and refocuses on close', () => {
    const dispose = vi.fn()
    vi.mocked(bindGestures).mockReturnValue(dispose)
    const { dialog, opener, image } = setup()
    expect(dialog.count('click')).toBe(1)
    expect(dialog.count('keydown')).toBe(1)
    expect(win.count('resize')).toBe(1)
    expect(doc.count('astro:before-swap')).toBe(1)
    dialog.close()
    expect(dispose).toHaveBeenCalledOnce()
    expect(dialog.count('click')).toBe(0)
    expect(dialog.count('keydown')).toBe(0)
    expect(win.count('resize')).toBe(0)
    expect(doc.count('astro:before-swap')).toBe(0)
    expect(root.classList.remove).toHaveBeenCalledWith(SCROLL_LOCK_CLASS)
    expect(image.removeAttribute).toHaveBeenCalledWith('src')
    expect(opener.focus).toHaveBeenCalledOnce()
  })

  it('closes the dialog before an Astro page swap', () => {
    const { dialog } = setup()
    doc.emit('astro:before-swap')
    expect(dialog.close).toHaveBeenCalledOnce()
  })

  it('re-clamps the view on window resize', () => {
    const { image } = setup()
    image.style.transform = ''
    win.emit('resize')
    expect(image.style.transform).toContain('scale(1)')
  })

  it('wires gestures that can close and toggle the dragging flag', () => {
    const { dialog, image } = setup()
    const host = vi.mocked(bindGestures).mock.calls[0]?.[0]
    host?.setDragging(true)
    expect(image.toggleAttribute).toHaveBeenCalledWith('data-dragging', true)
    host?.close()
    expect(dialog.close).toHaveBeenCalledOnce()
  })
})

describe('openViewer image states', () => {
  it('becomes ready when the image loads', () => {
    const { refs, image } = setup()
    image.onload?.()
    expect(refs.frame.dataset.state).toBe('ready')
  })

  it('is ready at once when the image is already cached', () => {
    const dialogImage = { complete: true, naturalWidth: 10 }
    const { dialog, refs } = setup()
    expect(refs.frame.dataset.state).toBe('loading')
    Object.assign(refs.image, dialogImage)
    dialog.emit('keydown', { key: 'ArrowRight', preventDefault: vi.fn() })
    expect(refs.frame.dataset.state).toBe('ready')
  })

  it('shows the error state and announces it', () => {
    const { refs, image } = setup()
    image.onerror?.()
    expect(refs.frame.dataset.state).toBe('error')
    expect(refs.status.textContent).toBe('This image could not be loaded.')
  })

  it('ignores a stale load or error after moving on', () => {
    const { refs, image, keydown } = setup()
    const { onload, onerror } = image
    keydown('ArrowRight')
    onload?.()
    onerror?.()
    expect(refs.frame.dataset.state).toBe('loading')
    expect(refs.status.textContent).toBe('B, image 2 of 3')
  })

  it('ignores late events once the dialog closed', () => {
    const { dialog, refs, image } = setup()
    const { onload, onerror } = image
    dialog.close()
    onload?.()
    onerror?.()
    expect(refs.frame.dataset.state).toBe('loading')
  })
})

describe('openViewer navigation', () => {
  it('wraps next past the last and prev before the first', () => {
    const { refs, press } = setup(items, 2)
    press('next')
    expect(refs.heading.textContent).toBe('A')
    press('prev')
    expect(refs.heading.textContent).toBe('C')
  })

  it('does not step in a single-image group', () => {
    const { refs, press, keydown } = setup([items[0] as ViewerItem])
    refs.status.textContent = ''
    press('next')
    keydown('ArrowLeft')
    expect(refs.status.textContent).toBe('')
  })

  it('resets the view when changing image', () => {
    const { image, press } = setup()
    press('rotateRight')
    expect(image.style.transform).toContain('rotate(90deg)')
    press('next')
    expect(image.style.transform).toContain('rotate(0deg)')
  })
})

describe('openViewer actions', () => {
  it('zooms in and out with announcements', () => {
    const { image, refs, press } = setup()
    press('zoomIn')
    expect(image.style.transform).toContain('scale(1.5)')
    expect(refs.status.textContent).toBe('Zoom 150%')
    press('zoomOut')
    expect(refs.status.textContent).toBe('Zoom 100%')
  })

  it('rotates both ways and resets', () => {
    const { image, press } = setup()
    press('rotateLeft')
    expect(image.style.transform).toContain('rotate(-90deg)')
    press('rotateRight')
    press('rotateRight')
    expect(image.style.transform).toContain('rotate(90deg)')
    press('zoomIn')
    press('reset')
    expect(image.style.transform).toBe(
      'translate(0px, 0px) scale(1) rotate(0deg)'
    )
  })

  it('closes from the close button', () => {
    const { dialog, press } = setup()
    press('close')
    expect(dialog.close).toHaveBeenCalledOnce()
  })

  it('downloads the current item', () => {
    const { press } = setup(items, 1)
    press('download')
    expect(downloadItem).toHaveBeenCalledWith(items[1])
  })

  it('ignores clicks that are not on an action button', () => {
    const { dialog, refs } = setup()
    refs.status.textContent = 'untouched'
    dialog.emit('click', { target: {} })
    dialog.emit('click', { target: new FakeElement() })
    dialog.emit('click', { target: new FakeElement('bogus') })
    expect(refs.status.textContent).toBe('untouched')
    expect(dialog.close).not.toHaveBeenCalled()
  })
})

describe('openViewer keyboard', () => {
  it('runs shortcuts and prevents the default', () => {
    const { keydown, refs } = setup()
    const event = keydown('ArrowRight')
    expect(event.preventDefault).toHaveBeenCalledOnce()
    expect(refs.heading.textContent).toBe('B')
    keydown('+')
    expect(refs.status.textContent).toBe('Zoom 150%')
  })

  it('leaves unknown keys alone', () => {
    const { keydown } = setup()
    expect(keydown('x').preventDefault).not.toHaveBeenCalled()
  })

  it.each(['ctrlKey', 'metaKey', 'altKey'])('ignores %s combos', (mod) => {
    const { keydown, refs } = setup()
    const event = keydown('ArrowRight', { [mod]: true })
    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(refs.heading.textContent).toBe('A')
  })
})
