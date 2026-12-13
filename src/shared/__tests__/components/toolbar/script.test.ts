import { afterEach, describe, expect, it, vi } from 'vitest'
import { initToolbar } from '@components/toolbar/script'

type Handler = (event: unknown) => void

class FakeElement {
  attrs = new Map<string, string>()
  classes = new Set<string>()
  listeners = new Map<string, Set<Handler>>()
  children: Record<string, FakeElement | undefined> = {}
  title = ''
  focus = vi.fn()
  scrollTo = vi.fn()
  classList = {
    toggle: (name: string, force: boolean) => {
      if (force) this.classes.add(name)
      else this.classes.delete(name)
    },
  }
  setAttribute(name: string, value: string) {
    this.attrs.set(name, value)
  }
  addEventListener(type: string, fn: Handler) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set())
    this.listeners.get(type)?.add(fn)
  }
  removeEventListener(type: string, fn: Handler) {
    this.listeners.get(type)?.delete(fn)
  }
  emit(type: string, event: unknown = {}) {
    for (const fn of this.listeners.get(type) ?? []) fn(event)
  }
  querySelector(selector: string) {
    return this.children[selector] ?? null
  }
  contains = (node: unknown) => node === this || node === this.inside
  inside: unknown = null
}
class FakeHTMLElement extends FakeElement {}
class FakeButton extends FakeElement {}

const mount = (
  options: {
    reduced?: boolean
    app?: boolean
    omit?: string
    icons?: boolean
  } = {}
) => {
  const { reduced = false, app = false, omit, icons = true } = options
  const root = new FakeHTMLElement()
  const toggle = new FakeButton()
  const actions = new FakeHTMLElement()
  const top = new FakeButton()
  const iconOpen = new FakeElement()
  const iconClose = new FakeElement()
  const prefs = new FakeButton()
  const children: Record<string, FakeElement | undefined> = {
    '[data-toolbar-toggle]': toggle,
    '[data-toolbar-actions]': actions,
    '[data-toolbar-top]': top,
    '[data-toolbar-prefs]': prefs,
    '[data-toolbar-icon-open]': icons ? iconOpen : undefined,
    '[data-toolbar-icon-close]': icons ? iconClose : undefined,
  }
  if (omit) children[omit] = undefined
  root.children = children
  const appEl = new FakeElement()
  const doc = new FakeElement()
  const win = { scrollTo: vi.fn(), matchMedia: () => ({ matches: reduced }) }
  vi.stubGlobal('HTMLElement', FakeHTMLElement)
  vi.stubGlobal('HTMLButtonElement', FakeButton)
  vi.stubGlobal('document', {
    querySelector: () => root,
    getElementById: () => (app ? appEl : null),
    addEventListener: doc.addEventListener.bind(doc),
    removeEventListener: doc.removeEventListener.bind(doc),
  })
  vi.stubGlobal('matchMedia', win.matchMedia)
  vi.stubGlobal('scrollTo', win.scrollTo)
  return {
    root,
    toggle,
    actions,
    top,
    prefs,
    iconOpen,
    iconClose,
    appEl,
    doc,
    win,
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('initToolbar', () => {
  it('returns undefined when there is no toolbar root', () => {
    vi.stubGlobal('HTMLElement', FakeHTMLElement)
    vi.stubGlobal('document', { querySelector: () => null })
    expect(initToolbar()).toBeUndefined()
  })

  it.each([
    '[data-toolbar-toggle]',
    '[data-toolbar-actions]',
    '[data-toolbar-top]',
  ])('returns undefined when %s is missing', (selector) => {
    mount({ omit: selector })
    expect(initToolbar()).toBeUndefined()
  })

  it('renders closed on init', () => {
    const { toggle, actions, iconOpen, iconClose } = mount()
    initToolbar()
    expect(actions.classes.has('hidden')).toBe(true)
    expect(actions.classes.has('flex')).toBe(false)
    expect(toggle.attrs.get('aria-expanded')).toBe('false')
    expect(toggle.attrs.get('aria-label')).toBe('Open menu')
    expect(toggle.title).toBe('Open menu')
    expect(toggle.classes.has('button-primary')).toBe(true)
    expect(iconOpen.classes.has('hidden')).toBe(false)
    expect(iconClose.classes.has('hidden')).toBe(true)
  })

  it('toggles open and closed from the toggle button', () => {
    const { toggle, actions, iconOpen, iconClose } = mount()
    initToolbar()
    toggle.emit('click')
    expect(actions.classes.has('flex')).toBe(true)
    expect(actions.classes.has('hidden')).toBe(false)
    expect(toggle.attrs.get('aria-expanded')).toBe('true')
    expect(toggle.attrs.get('aria-label')).toBe('Close menu')
    expect(toggle.title).toBe('Close menu')
    expect(toggle.classes.has('button-ghost')).toBe(true)
    expect(iconOpen.classes.has('hidden')).toBe(true)
    expect(iconClose.classes.has('hidden')).toBe(false)
    toggle.emit('click')
    expect(toggle.attrs.get('aria-expanded')).toBe('false')
  })

  it('asks the player to open the preferences and closes itself', () => {
    const { toggle, prefs, actions } = mount()
    const dispatch = vi.fn()
    vi.stubGlobal('dispatchEvent', dispatch)
    vi.stubGlobal(
      'CustomEvent',
      class {
        constructor(public type: string) {}
      }
    )
    initToolbar()
    toggle.emit('click')
    prefs.emit('click')
    expect(dispatch).toHaveBeenCalledOnce()
    expect(dispatch.mock.calls[0]?.[0].type).toBe('anidev:player:open-prefs')
    expect(actions.classes.has('hidden')).toBe(true)
  })

  it('works without icon elements', () => {
    const { toggle } = mount({ icons: false })
    initToolbar()
    expect(() => toggle.emit('click')).not.toThrow()
  })

  it('closes on an outside press but not an inside one', () => {
    const { toggle, root, doc } = mount()
    initToolbar()
    doc.emit('mousedown', { target: {} })
    expect(toggle.attrs.get('aria-expanded')).toBe('false')
    toggle.emit('click')
    root.inside = toggle
    doc.emit('mousedown', { target: toggle })
    expect(toggle.attrs.get('aria-expanded')).toBe('true')
    doc.emit('mousedown', { target: {} })
    expect(toggle.attrs.get('aria-expanded')).toBe('false')
  })

  it('closes on Escape and returns focus to the toggle', () => {
    const { toggle, doc } = mount()
    initToolbar()
    doc.emit('keydown', { key: 'Escape' })
    expect(toggle.focus).not.toHaveBeenCalled()
    toggle.emit('click')
    doc.emit('keydown', { key: 'a' })
    expect(toggle.attrs.get('aria-expanded')).toBe('true')
    doc.emit('keydown', { key: 'Escape' })
    expect(toggle.attrs.get('aria-expanded')).toBe('false')
    expect(toggle.focus).toHaveBeenCalledOnce()
  })

  it('scrolls #app to top smoothly when present', () => {
    const { top, appEl, win } = mount({ app: true })
    initToolbar()
    top.emit('click')
    expect(appEl.scrollTo).toHaveBeenCalledWith({
      top: 0,
      behavior: 'smooth',
    })
    expect(win.scrollTo).not.toHaveBeenCalled()
  })

  it('falls back to the window and honors reduced motion', () => {
    const { top, win } = mount({ reduced: true })
    initToolbar()
    top.emit('click')
    expect(win.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'auto' })
  })

  it('destroy removes all listeners', () => {
    const { toggle, top, doc } = mount()
    const controls = initToolbar()
    controls?.destroy()
    expect(toggle.listeners.get('click')?.size).toBe(0)
    expect(top.listeners.get('click')?.size).toBe(0)
    expect(doc.listeners.get('mousedown')?.size).toBe(0)
    expect(doc.listeners.get('keydown')?.size).toBe(0)
  })
})
