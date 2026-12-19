// @vitest-environment happy-dom
/**
 * Double-page layout of the manga reader: a real spread that fills the frame,
 * with the real session store, engine and reader.
 *
 * @module domains/player/__tests__/components/manga-double-page
 */
import { MangaReader } from '@player/components/MangaReader'
import { MangaReaderEngine } from '@player/engines/manga'
import type { MangaSource } from '@player/manga-sources'
import { createMangaSession } from '@player/services/manga-session'
import type { MangaSession } from '@player/services/manga-session'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import type { Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  holder,
  makeMangaItem,
  stubReaderGlobals,
} from '@player/__tests__/helpers/manga-reader-env'

const item = makeMangaItem('Kaguya', 'fake', 'en-1')

await vi.hoisted(() => import('@player/__tests__/helpers/manga-reader-env'))
holder.item = item
holder.size = { width: 600, height: 800 }

/** Seven pages with no size known, like the live API source. */
const source: MangaSource = {
  id: 'fake',
  listLanguages: async () => ['en'],
  listChapters: async () => [
    { id: 'en-1', number: '1', language: 'en', title: 'One' },
  ],
  getPages: async () =>
    Array.from({ length: 7 }, (_, index) => ({
      index,
      url: `/page-${index}.jpg`,
    })),
} as unknown as MangaSource

let root: Root
let host: HTMLElement
let session: MangaSession

/** Makes every page image look already decoded at 800x1200. */
const stubDecoded = () => {
  const proto = HTMLImageElement.prototype
  vi.spyOn(proto, 'complete', 'get').mockReturnValue(true)
  vi.spyOn(proto, 'naturalWidth', 'get').mockReturnValue(800)
  vi.spyOn(proto, 'naturalHeight', 'get').mockReturnValue(1200)
}

const mount = async (reading: { direction: 'ltr' | 'rtl' }) => {
  session = createMangaSession({
    source,
    storage: { getItem: () => null, setItem: () => {} } as unknown as Storage,
    openChapter: vi.fn(),
  })
  holder.session = session
  const engine = new MangaReaderEngine({ source, preloadImage: () => () => {} })
  session.bind(engine)
  await engine.load(item, { signal: new AbortController().signal })
  session.controls.setReading({ mode: 'double', ...reading })
  await act(async () => root.render(<MangaReader />))
}

const box = () =>
  host.querySelector<HTMLElement>('[data-manga-viewport]')
    ?.firstElementChild as HTMLElement
const shownPages = () =>
  [...box().querySelectorAll<HTMLImageElement>('img')].map((image) =>
    Number(image.dataset.pageIndex)
  )
const go = (step: 'next' | 'previous') =>
  act(async () => session.controls[step]())

beforeEach(() => {
  stubReaderGlobals()
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('double page spread', () => {
  it('shows the cover alone, then pairs, then a last odd page alone', async () => {
    await mount({ direction: 'ltr' })
    expect(shownPages()).toEqual([0])
    await go('next')
    expect(shownPages()).toEqual([1, 2])
    await go('next')
    expect(shownPages()).toEqual([3, 4])
    await go('next')
    expect(shownPages()).toEqual([5, 6])
    await go('previous')
    expect(shownPages()).toEqual([3, 4])
    expect(session.store.getState().position).toBe(3)
  })

  it.each(['ltr', 'rtl'] as const)(
    'fills the frame with two equal halves in %s before any image reports its size',
    async (direction) => {
      await mount({ direction })
      await go('next')
      expect(box().getAttribute('dir')).toBe(direction)
      // Height fit: 800 / 1000 reserved footprint, two 560px halves.
      expect(box().children).toHaveLength(2)
      for (const slot of box().children)
        expect(slot.className).toContain('flex-1')
      expect(Number.parseFloat(box().style.width)).toBeCloseTo(1120, 0)
    }
  )

  it('reports the size of an image that was already decoded on mount', async () => {
    stubDecoded()
    await mount({ direction: 'rtl' })
    await go('next')
    const { pages } = session.store.getState()
    expect(pages[1]).toMatchObject({ width: 800, height: 1200 })
    expect(pages[2]).toMatchObject({ width: 800, height: 1200 })
    // 2 x 800 wide at 800 / 1200 height fit.
    expect(Number.parseFloat(box().style.width)).toBeCloseTo(1067, 0)
  })

  it('keeps each page undistorted inside its half', async () => {
    await mount({ direction: 'ltr' })
    await go('next')
    for (const image of box().querySelectorAll('img'))
      expect(image.className).toContain('object-contain')
  })
})
