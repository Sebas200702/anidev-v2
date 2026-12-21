/**
 * Reading progress of the reused manga engine when the chapter changes.
 *
 * @module domains/player/__tests__/engines/manga/chapter-progress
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

describe('progress when the chapter changes', () => {
  it('sends the held last page of the previous chapter', async () => {
    const { engine, load, bodies, tick } = setup()
    await load(item('en-1'))
    engine.seek(5)
    await vi.waitFor(() => expect(bodies).toHaveLength(1))
    tick(500)
    engine.seek(6)
    await load(item('en-2'))
    expect(bodies).toContainEqual(
      expect.objectContaining({ chapterId: 'en-1', page: 6 })
    )
  })

  it('flushes on destroy and removes the pagehide listener', async () => {
    const add = vi.fn()
    const remove = vi.fn()
    vi.stubGlobal('addEventListener', add)
    vi.stubGlobal('removeEventListener', remove)
    const { engine, load, bodies, tick } = setup()
    await load(item('en-1'))
    engine.seek(5)
    await vi.waitFor(() => expect(bodies).toHaveLength(1))
    tick(500)
    engine.seek(6)
    engine.destroy()
    expect(bodies).toContainEqual(expect.objectContaining({ page: 6 }))
    const handler = add.mock.calls.find(([name]) => name === 'pagehide')?.[1]
    expect(handler).toBeDefined()
    expect(remove).toHaveBeenCalledWith('pagehide', handler)
  })
})
