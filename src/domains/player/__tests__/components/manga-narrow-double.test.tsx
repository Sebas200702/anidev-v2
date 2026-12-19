// @vitest-environment happy-dom
/**
 * Double page mode on a phone-sized portrait screen renders one page, and
 * stays a spread on wide screens.
 *
 * @module domains/player/__tests__/components/manga-narrow-double
 */
import { MangaReader } from '@player/components/MangaReader'
import { MangaReaderEngine } from '@player/engines/manga'
import type { MangaSource } from '@player/manga-sources'
import {
  createMangaSession,
  type MangaSession,
} from '@player/services/manga-session'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  holder,
  makeMangaItem,
  stubReaderGlobals,
} from '@player/__tests__/helpers/manga-reader-env'

const item = makeMangaItem('Kaguya', 'fake', 'en-1')

await vi.hoisted(() => import('@player/__tests__/helpers/manga-reader-env'))
holder.item = item
holder.size = { width: 390, height: 800 }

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

const setScreen = (width: number, height: number) => {
  vi.stubGlobal('innerWidth', width)
  vi.stubGlobal('innerHeight', height)
}

const mount = async () => {
  const storage = {
    getItem: () => null,
    setItem: vi.fn(),
  } as unknown as Storage
  session = createMangaSession({ source, storage, openChapter: vi.fn() })
  holder.session = session
  const engine = new MangaReaderEngine({ source, preloadImage: () => () => {} })
  session.bind(engine)
  await engine.load(item, { signal: new AbortController().signal })
  session.controls.setReading({ mode: 'double', direction: 'ltr' })
  await act(async () => root.render(<MangaReader />))
}

const shownPages = () =>
  [
    ...host
      .querySelector('[data-manga-viewport]')!
      .querySelectorAll<HTMLImageElement>('img'),
  ].map((image) => Number(image.dataset.pageIndex))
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

describe('double page on a narrow portrait screen', () => {
  it('shows one page per screen and steps one page at a time', async () => {
    setScreen(390, 844)
    await mount()
    await go('next')
    expect(shownPages()).toEqual([1])
    await go('next')
    expect(shownPages()).toEqual([2])
    expect(session.store.getState().position).toBe(2)
  })

  it('keeps the stored preference as double', async () => {
    setScreen(390, 844)
    await mount()
    expect(session.store.getState().reading.mode).toBe('double')
  })

  it('still renders a spread on a wide screen', async () => {
    setScreen(1280, 800)
    await mount()
    await go('next')
    expect(shownPages()).toEqual([1, 2])
  })
})
