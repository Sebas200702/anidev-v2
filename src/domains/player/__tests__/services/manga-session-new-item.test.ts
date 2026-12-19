/**
 * The session drops the previous chapter when another engine takes over.
 *
 * @module domains/player/__tests__/services/manga-session-new-item
 */
import { MangaReaderEngine } from '@player/engines/manga'
import { FixtureMangaSource } from '@player/manga-sources'
import { createMangaSession } from '@player/services/manga-session'
import { describe, expect, it, vi } from 'vitest'
import {
  fixtureMangaItem,
  memoryStorage,
} from '@player/__tests__/helpers/manga-fixtures'

const signal = new AbortController().signal

describe('manga session when a new item starts loading', () => {
  it('shows no old pages and reports loading until the new chapter resolves', async () => {
    const source = new FixtureMangaSource()
    const session = createMangaSession({
      source,
      storage: memoryStorage(),
      openChapter: vi.fn(),
    })
    const first = new MangaReaderEngine({
      source,
      preloadImage: () => () => {},
    })
    session.bind(first)
    await first.load(fixtureMangaItem('Frieren', 'en-2', 'en'), { signal })
    expect(session.store.getState().pages).toHaveLength(8)

    let release = () => {}
    const gate = new Promise<void>((resolve) => (release = resolve))
    const getPages = source.getPages.bind(source)
    source.getPages = async (ref) => {
      await gate
      return getPages(ref)
    }
    const second = new MangaReaderEngine({
      source,
      preloadImage: () => () => {},
    })
    session.bind(second)
    const loading = second.load(fixtureMangaItem('Berserk', 'en-1', 'en'), {
      signal,
    })

    const pending = session.store.getState()
    expect(pending.status).toBe('loading')
    expect(pending.pages).toEqual([])
    expect(pending.total).toBe(0)
    expect(pending.chapters).toEqual([])

    release()
    await loading
    const done = session.store.getState()
    expect(done.status).toBe('ready')
    expect(done.pages).toHaveLength(8)
  })
})
