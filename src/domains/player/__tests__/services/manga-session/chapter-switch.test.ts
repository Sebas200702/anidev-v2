/**
 * The reader session while the reused engine opens another chapter.
 *
 * @module domains/player/__tests__/services/manga-session/chapter-switch
 */
import { MangaReaderEngine } from '@player/engines/manga'
import { createMangaSession } from '@player/services/manga-session'
import { describe, expect, it, vi } from 'vitest'
import {
  fixtureMangaItem,
  memoryStorage,
} from '@player/__tests__/helpers/manga-fixtures'
import { GatedMangaSource } from '@player/__tests__/helpers/manga-gated-source'

const item = (chapterId: string) => fixtureMangaItem('Frieren', chapterId, 'en')

const setup = async () => {
  const source = new GatedMangaSource()
  const engine = new MangaReaderEngine({ source, preloadImage: () => () => {} })
  const session = createMangaSession({
    source,
    storage: memoryStorage(),
    openChapter: vi.fn(),
  })
  session.bind(engine)
  const load = (chapterId: string) =>
    engine.load(item(chapterId), { signal: new AbortController().signal })
  await load('en-1')
  await vi.waitFor(() => expect(session.store.getState().next).not.toBeNull())
  return { engine, session, source, load }
}

describe('manga session across chapters', () => {
  it('shows nothing of the previous chapter while the next one loads', async () => {
    const { session, source, load } = await setup()
    session.controls.next()
    source.holdNext()
    const pending = load('en-2')
    expect(session.store.getState()).toMatchObject({
      status: 'loading',
      position: 0,
      total: 0,
      pages: [],
      previous: null,
      next: null,
    })
    session.controls.next()
    expect(session.store.getState().status).toBe('loading')
    source.release()
    await pending
    expect(session.store.getState()).toMatchObject({
      status: 'ready',
      total: 8,
    })
    await vi.waitFor(() =>
      expect(session.store.getState().next?.chapterId).toBe('en-3')
    )
  })

  it('has no neighbour when the chapter list fails, and does not reject', async () => {
    const { session, source, load } = await setup()
    source.isChapterListDown = true
    await load('en-2')
    await new Promise((resolve) => setTimeout(resolve, 20))
    expect(session.store.getState().next).toBeNull()
    expect(session.store.getState().previous).toBeNull()
  })

  it('still reads: turn pages, then the next chapter', async () => {
    const { session, load } = await setup()
    session.controls.next()
    session.controls.next()
    expect(session.store.getState().position).toBe(2)
    await load('en-2')
    expect(session.store.getState()).toMatchObject({ position: 0, total: 8 })
    session.controls.next()
    expect(session.store.getState().position).toBe(1)
  })
})
