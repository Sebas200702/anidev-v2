/**
 * The reused manga engine opening another chapter: no stale state, no lost
 * progress, per-type layout, and language races.
 *
 * @module domains/player/__tests__/engines/manga/chapter-switch
 */
import {
  MangaProgressStore,
  MangaReaderEngine,
  createMangaProgressSync,
} from '@player/engines/manga'
import type { EngineEvent, MangaItem } from '@player/types'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  fixtureMangaItem,
  memoryStorage,
} from '@player/__tests__/helpers/manga-fixtures'
import { GatedMangaSource } from '@player/__tests__/helpers/manga-gated-source'

const item = (chapterId: string, mangaType?: string): MangaItem => {
  const base = fixtureMangaItem('Chapter', chapterId, chapterId.slice(0, 2))
  return { ...base, payload: { ...base.payload, mangaType } }
}

const setup = (preferredLanguage?: () => string | undefined) => {
  const source = new GatedMangaSource()
  const preloaded: string[] = []
  const bodies: Array<{ chapterId: string; page: number }> = []
  let clock = 1_000_000
  const sync = createMangaProgressSync({
    fetchImpl: async (_url, init) => {
      bodies.push(JSON.parse(String(init?.body)))
      return new Response(null, { status: 200 })
    },
    canSync: () => true,
    canFlush: () => true,
    ensureSession: async () => true,
    userId: () => null,
    intervalMs: 3000,
  })
  const engine = new MangaReaderEngine({
    source,
    progress: new MangaProgressStore(memoryStorage(), sync, () => clock),
    preferredLanguage,
    preloadImage: (url) => {
      preloaded.push(url)
      return () => {}
    },
  })
  const events: EngineEvent[] = []
  engine.subscribe((event) => events.push(event))
  const load = (target: MangaItem) =>
    engine.load(target, { startAt: 0, signal: new AbortController().signal })
  return {
    engine,
    source,
    events,
    load,
    preloaded,
    bodies,
    tick: (ms: number) => (clock += ms),
  }
}

afterEach(() => vi.unstubAllGlobals())

describe('MangaReaderEngine opening another chapter', () => {
  it('drops the previous chapter as soon as a load starts', async () => {
    const { engine, source, events, load } = setup()
    await load(item('en-1'))
    source.holdNext()
    const pending = load(item('en-2'))
    expect(engine.getRef()).toBeNull()
    expect(engine.getPages()).toEqual([])
    expect(engine.getSnapshot()).toMatchObject({
      duration: 0,
      status: 'loading',
    })
    expect(events).toContainEqual({ type: 'statuschange' })
    engine.next()
    expect(events).not.toContainEqual({ type: 'ended' })
    source.release()
    await pending
    expect(engine.getRef()?.chapterId).toBe('en-2')
  })

  it('preloads the first pages of the new chapter', async () => {
    const { load, preloaded } = setup()
    await load(item('en-1'))
    await load(item('en-2'))
    expect(preloaded).toContain('/fixtures/manga/en-2/1.webp')
  })

  it('still reads: open, turn pages, open the next chapter, progress saved', async () => {
    const { engine, load, bodies } = setup()
    await load(item('en-1'))
    engine.next()
    engine.next()
    await load(item('en-2'))
    expect(engine.getSnapshot()).toMatchObject({
      position: 0,
      duration: 8,
      status: 'ready',
    })
    engine.seek(4)
    await vi.waitFor(() =>
      expect(bodies).toContainEqual(
        expect.objectContaining({ chapterId: 'en-1', page: 1 })
      )
    )
    expect(engine.getRef()?.chapterId).toBe('en-2')
  })
})

describe('layout per content type', () => {
  it('keeps the viewer choice for manga but opens a manhwa vertical', async () => {
    const { engine, load } = setup()
    await load(item('en-1', 'manga'))
    engine.setReading({ mode: 'double' })
    await load(item('en-2', 'manhwa'))
    expect(engine.reading.state).toEqual({
      direction: 'vertical',
      mode: 'vertical',
    })
    await load(item('en-3', 'manga'))
    expect(engine.reading.state).toEqual({ direction: 'rtl', mode: 'double' })
  })
})

describe('language races', () => {
  it('ignores a language switch that resolves after another chapter opened', async () => {
    const { engine, source, load } = setup()
    await load(item('en-1'))
    source.holdNext('es')
    const switching = engine.switchLanguage('es')
    await load(item('en-2'))
    source.release()
    expect(await switching).toBeNull()
    expect(engine.getRef()?.chapterId).toBe('en-2')
  })

  it('opens in the original language when the preferred one fails', async () => {
    const { engine, source, load } = setup(() => 'es')
    source.failing.add('es')
    await load(item('en-1'))
    expect(engine.getSnapshot().status).toBe('ready')
    expect(engine.getRef()?.language).toBe('en')
  })
})
