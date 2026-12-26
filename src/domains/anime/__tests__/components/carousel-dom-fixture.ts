/**
 * Fake DOM for the anime carousel controller tests: elements that record
 * attributes and listeners, mounted behind a stubbed `document`/`window`.
 *
 * @module domains/anime/__tests__/components/carousel-dom-fixture
 */
import { vi } from 'vitest'

type Listener = (event?: unknown) => void

export const makeEl = () => {
  const listeners = new Map<string, Set<Listener>>()
  const attrs = new Map<string, string>()
  return {
    style: {} as Record<string, string>,
    textContent: '',
    attrs,
    listeners,
    dataset: {} as Record<string, string>,
    setAttribute: (name: string, value: string) => attrs.set(name, value),
    toggleAttribute: (name: string, force: boolean) => {
      if (force) attrs.set(name, '')
      else attrs.delete(name)
    },
    addEventListener: (type: string, fn: Listener) => {
      if (!listeners.has(type)) listeners.set(type, new Set())
      listeners.get(type)?.add(fn)
    },
    removeEventListener: (type: string, fn: Listener) => {
      listeners.get(type)?.delete(fn)
    },
    emit: (type: string, event?: unknown) => {
      for (const fn of listeners.get(type) ?? []) fn(event)
    },
    click: () => {
      for (const fn of listeners.get('click') ?? []) fn()
    },
    count: () =>
      [...listeners.values()].reduce((sum, set) => sum + set.size, 0),
  }
}

export type El = ReturnType<typeof makeEl>

export const mount = (
  options: {
    total?: number
    reduced?: boolean
    buttons?: boolean
    hidden?: boolean
  } = {}
) => {
  const { total = 3, reduced = false, buttons = true, hidden = false } = options
  const slides = Array.from({ length: total }, (_, index) =>
    Object.assign(makeEl(), {
      querySelector: (selector: string) =>
        selector.includes('title')
          ? { textContent: ` Title ${index + 1} ` }
          : null,
    })
  )
  const tabs = Array.from({ length: total }, makeEl)
  const root = Object.assign(makeEl(), {
    dataset: { total: String(total) } as Record<string, string>,
    isConnected: true,
  })
  const prev = makeEl()
  const next = makeEl()
  const pause = makeEl()
  const upNext = makeEl()
  const byId: Record<string, unknown> = { 'shared-carousel': root }
  if (buttons) {
    byId['shared-carousel-prev'] = prev
    byId['shared-carousel-next'] = next
    byId['shared-carousel-pause'] = pause
  }
  const doc = Object.assign(makeEl(), {
    hidden,
    getElementById: (id: string) => byId[id] ?? null,
    querySelector: (selector: string) =>
      selector.includes('up-next') ? upNext : null,
    querySelectorAll: (selector: string) =>
      selector.includes('tab') ? tabs : slides,
  })
  vi.stubGlobal('document', doc)
  vi.stubGlobal('window', { matchMedia: () => ({ matches: reduced }) })
  return { root, slides, tabs, prev, next, pause, upNext, doc }
}

export const activeIndex = (slides: El[]) =>
  slides.findIndex((slide) => slide.style.opacity === '1')

export const swipe = (root: El, fromX: number, toX: number) => {
  root.emit('pointerdown', { pointerType: 'touch', clientX: fromX })
  root.emit('pointerup', { pointerType: 'touch', clientX: toX })
}
