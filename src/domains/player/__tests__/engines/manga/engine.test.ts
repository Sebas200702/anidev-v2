import { describe, expect, it, vi } from 'vitest'
import { MangaEngine, MangaProgressStore } from '@player/engines/manga'
import { FixtureMangaSource } from '@player/manga-sources'
import type { EngineEvent, MangaItem } from '@player/types'

const item = (chapterId = 'en-1', language = 'en'): MangaItem => ({
  uid: 'u1',
  resourceId: `manga:${chapterId}`,
  kind: 'manga',
  title: 'Chapter',
  transition: { crossfadeSeconds: 0, autoAdvance: false },
  payload: { sourceId: 'fixture', mangaId: '1', chapterId, language },
})

const memoryStorage = (): Storage => {
  const map = new Map<string, string>()
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
  } as Storage
}

const setup = (mangaType?: string) => {
  const storage = memoryStorage()
  const loaded: string[] = []
  const released: string[] = []
  const engine = new MangaEngine({
    source: new FixtureMangaSource(),
    progress: new MangaProgressStore(storage),
    mangaType,
    preloadImage: (url) => {
      loaded.push(url)
      return () => released.push(url)
    },
  })
  const events: EngineEvent[] = []
  engine.subscribe((event) => events.push(event))
  const load = (target = item(), startAt?: number) =>
    engine.load(target, { startAt, signal: new AbortController().signal })
  return { engine, events, load, loaded, released, storage }
}

describe('MangaEngine paging', () => {
  it('is paged: position is a page index and duration the page count', async () => {
    const { engine, load, events } = setup()
    expect(engine.capabilities.temporal).toBe(false)
    await load()
    expect(engine.getSnapshot()).toMatchObject({
      position: 0,
      duration: 8,
      status: 'ready',
    })
    expect(events).toContainEqual({ type: 'ready' })
  })

  it('goes page by page and ends only after the last page', async () => {
    const { engine, load, events } = setup()
    await load(item(), 6)
    engine.next()
    expect(engine.getSnapshot()).toMatchObject({ position: 7, status: 'ready' })
    engine.next()
    expect(engine.getSnapshot()).toMatchObject({ position: 7, status: 'ended' })
    expect(events).toContainEqual({ type: 'ended' })
    engine.previous()
    expect(engine.getSnapshot().position).toBe(6)
    expect(engine.getSnapshot().status).toBe('paused')
  })

  it('moves by spread in double mode, wide pages alone', async () => {
    const { engine, load } = setup()
    await load()
    engine.reading.setMode('double')
    const seen = [engine.getSnapshot().position]
    for (let i = 0; i < 4; i += 1) {
      engine.next()
      seen.push(engine.getSnapshot().position)
    }
    expect(seen).toEqual([0, 1, 3, 4, 6])
  })

  it('saves progress per chapter and resumes from it', async () => {
    const { engine, load, storage } = setup()
    await load()
    engine.seek(4)
    const again = new MangaEngine({
      source: new FixtureMangaSource(),
      progress: new MangaProgressStore(storage),
    })
    await again.load(item(), { signal: new AbortController().signal })
    expect(again.getSnapshot().position).toBe(4)
  })

  it('resumes saved progress when the coordinator asks for page 0', async () => {
    const { engine, load, storage } = setup()
    await load()
    engine.seek(4)
    const again = new MangaEngine({
      source: new FixtureMangaSource(),
      progress: new MangaProgressStore(storage),
    })
    // The coordinator always passes startAt (0 for an item with no position).
    await again.load(item(), {
      startAt: 0,
      signal: new AbortController().signal,
    })
    expect(again.getSnapshot().position).toBe(4)
  })

  it('treats an empty chapter as nothing to read, not an error', async () => {
    const { engine, load } = setup()
    await load(item('missing'))
    expect(engine.getSnapshot()).toMatchObject({
      duration: 0,
      status: 'ready',
    })
    expect(engine.getSnapshot().error).toBeUndefined()
  })
})

describe('MangaEngine integer pages', () => {
  it('floors a fractional start and seek', async () => {
    const { engine, load } = setup()
    await load(item(), 2.952)
    expect(engine.getSnapshot().position).toBe(2)
    engine.seek(4.4)
    expect(engine.getSnapshot().position).toBe(4)
  })

  it('clamps an out-of-range or non-finite start to a real page', async () => {
    const { engine, load } = setup()
    await load(item(), 999.7)
    expect(engine.getSnapshot().position).toBe(7)
    await load(item(), Number.NaN)
    expect(engine.getSnapshot().position).toBe(0)
  })
})

describe('MangaEngine reading state', () => {
  it('defaults direction and mode from the manga type', () => {
    expect(setup('manhwa').engine.reading.state).toEqual({
      mode: 'vertical',
      direction: 'vertical',
    })
    expect(setup().engine.reading.state).toEqual({
      mode: 'single',
      direction: 'rtl',
    })
  })

  it('switches language on the same chapter number, keeping the page', async () => {
    const { engine, load } = setup()
    await load(item('en-2'), 5)
    const next = await engine.switchLanguage('es')
    expect(next).toEqual({ mangaId: '1', chapterId: 'es-2', language: 'es' })
    expect(engine.getSnapshot().position).toBe(5)
    expect(await engine.switchLanguage('fr')).toBeNull()
    expect(engine.getSnapshot().position).toBe(5)
  })
})

describe('MangaEngine preload', () => {
  it('loads N ahead and 1 behind, releasing pages that leave the window', async () => {
    const { engine, load, loaded, released } = setup()
    await load()
    expect(loaded).toHaveLength(4)
    engine.seek(5)
    expect(released).toHaveLength(4)
    expect(engine.getSnapshot().buffered).toBe(8)
  })

  it('retries failing page images through the existing helper on attach', async () => {
    const { engine } = setup()
    const surface = {
      addEventListener: vi.fn(),
      querySelectorAll: vi.fn(() => []),
    }
    engine.attach(surface as unknown as HTMLElement)
    expect(surface.addEventListener).toHaveBeenCalledWith(
      'error',
      expect.any(Function),
      true
    )
  })
})

describe('MangaEngine reading details', () => {
  it('records the page count and chapter number with each page change', async () => {
    const { engine, load, storage } = setup()
    await load({ ...item(), subtitle: 'Ch. 3' })
    engine.seek(2)
    const saved = JSON.parse(
      storage.getItem('anidev:manga:progress-meta:guest:fixture:1:en-1') ?? '{}'
    )
    expect(saved).toMatchObject({ page: 2, pageCount: 8, chapterNumber: 3 })
  })
})
