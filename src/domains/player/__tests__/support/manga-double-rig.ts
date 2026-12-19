/**
 * Shared rig for the double-page manga reader specs: a fake seven-page
 * source, the mount helper and the host lifecycle hooks.
 *
 * @module domains/player/__tests__/support/manga-double-rig
 */
import { MangaReader } from '@player/components/MangaReader'
import { MangaReaderEngine } from '@player/engines/manga'
import type { MangaSource } from '@player/manga-sources'
import {
  createMangaSession,
  type MangaSession,
} from '@player/services/manga-session'
import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, vi } from 'vitest'
import {
  holder,
  type makeMangaItem,
  stubReaderGlobals,
} from '@player/__tests__/helpers/manga-reader-env'

/** Seven pages with no size known, like the live API source. */
export const fakeSource: MangaSource = {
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

/**
 * Registers the host lifecycle hooks and returns the mount helpers.
 *
 * @param item - Manga item the engine loads.
 */
export const setupDoubleReaderRig = (
  item: ReturnType<typeof makeMangaItem>
) => {
  let root: Root
  let host: HTMLElement
  let session: MangaSession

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

  const mount = async (reading: { direction: 'ltr' | 'rtl' }) => {
    session = createMangaSession({
      source: fakeSource,
      storage: {
        getItem: () => null,
        setItem: () => {},
      } as unknown as Storage,
      openChapter: vi.fn(),
    })
    holder.session = session
    const engine = new MangaReaderEngine({
      source: fakeSource,
      preloadImage: () => () => {},
    })
    session.bind(engine)
    await engine.load(item, { signal: new AbortController().signal })
    session.controls.setReading({ mode: 'double', ...reading })
    await act(async () => root.render(createElement(MangaReader)))
  }

  const go = (step: 'next' | 'previous') =>
    act(async () => session.controls[step]())

  return {
    mount,
    go,
    host: () => host,
    session: () => session,
  }
}
