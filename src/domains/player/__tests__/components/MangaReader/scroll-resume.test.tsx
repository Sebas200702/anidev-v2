// @vitest-environment happy-dom
/**
 * Continuous reading: resuming a saved page must not be overwritten by the
 * pages that happen to be visible while lazy images still lay out.
 *
 * @module domains/player/__tests__/components/MangaReader/scroll-resume
 */
import { ScrollView } from '@player/components/MangaReader/ScrollView'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const m = vi.hoisted(() => ({
  controls: { seek: vi.fn(), reportPageSize: vi.fn() },
  state: undefined as unknown,
  observe: undefined as undefined | ((entries: unknown[]) => void),
}))
vi.mock('@player/components/MangaReader/use-manga-session', () => ({
  useMangaSession: (select: (s: unknown) => unknown) => select(m.state),
  getMangaControls: () => m.controls,
}))
vi.mock('@player/components/MangaReader/PageImage', () => ({
  PageImage: ({ page }: { page: { index: number; url: string } }) => (
    <img data-page-index={page.index} src={page.url} alt="" />
  ),
}))

const pagesOf = (chapter: string) =>
  Array.from({ length: 8 }, (_, index) => ({
    index,
    url: `/${chapter}/${index}.webp`,
  }))
const makeState = (position: number, pages = pagesOf('a')) => ({
  position,
  pages,
  reading: { mode: 'vertical', direction: 'vertical' },
  visual: { brightness: 1, contrast: 1, saturation: 1, crop: 0 },
})

let root: Root
let host: HTMLElement
const render = async () => act(async () => root.render(<ScrollView />))
const see = (index: number) =>
  act(async () => {
    const target = host.querySelector(`[data-index="${index}"]`)
    m.observe?.([{ isIntersecting: true, intersectionRatio: 1, target }])
  })

beforeEach(() => {
  vi.clearAllMocks()
  ;(
    globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }
  ).IS_REACT_ACT_ENVIRONMENT = true
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: (entries: unknown[]) => void) {
        m.observe = callback
      }
      observe() {}
      disconnect() {}
    }
  )
  Element.prototype.scrollIntoView = vi.fn()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  vi.unstubAllGlobals()
})

describe('ScrollView resume', () => {
  it('ignores visible pages until the resume target has loaded', async () => {
    m.state = makeState(5)
    await render()
    await see(0)
    expect(m.controls.seek).not.toHaveBeenCalled()
    await act(async () => {
      host
        .querySelector('[data-index="5"] img')
        ?.dispatchEvent(new Event('load'))
    })
    await see(2)
    expect(m.controls.seek).toHaveBeenCalledWith(2)
  })

  it('reports the visible page at once when starting from the top', async () => {
    m.state = makeState(0)
    await render()
    await see(1)
    expect(m.controls.seek).toHaveBeenCalledWith(1)
  })

  it('remounts the pages of another chapter instead of reusing them', async () => {
    m.state = makeState(0)
    await render()
    const first = host.querySelector('[data-index="0"]')
    m.state = makeState(0, pagesOf('b'))
    await render()
    expect(host.querySelector('[data-index="0"]')).not.toBe(first)
  })
})
