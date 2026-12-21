/**
 * Unit tests for the reader engine's accessors and reading changes.
 *
 * @module domains/player/__tests__/engines/manga/reader
 */
import { MangaReaderEngine } from '@player/engines/manga'
import { FixtureMangaSource } from '@player/manga-sources'
import type { EngineEvent, MangaItem } from '@player/types'
import { describe, expect, it } from 'vitest'

const item = (mangaType?: string): MangaItem => ({
  uid: 'u1',
  resourceId: 'manga:en-1',
  kind: 'manga',
  title: 'Chapter',
  transition: { crossfadeSeconds: 0, autoAdvance: false },
  payload: {
    sourceId: 'fixture',
    mangaId: '1',
    chapterId: 'en-1',
    language: 'en',
    mangaType,
  },
})

const setup = async (mangaType?: string) => {
  const engine = new MangaReaderEngine({
    source: new FixtureMangaSource(),
    preloadImage: () => () => {},
  })
  const events: EngineEvent[] = []
  engine.subscribe((event) => events.push(event))
  await engine.load(item(mangaType), { signal: new AbortController().signal })
  return { engine, events }
}

describe('MangaReaderEngine', () => {
  it('exposes the loaded pages and chapter', async () => {
    const { engine } = await setup()
    expect(engine.getPages()).toHaveLength(8)
    expect(engine.getRef()).toEqual({
      mangaId: '1',
      chapterId: 'en-1',
      language: 'en',
    })
  })

  it('takes the reading defaults from the manga type of the item', async () => {
    const { engine } = await setup('manhwa')
    expect(engine.reading.state).toEqual({
      direction: 'vertical',
      mode: 'vertical',
    })
  })

  it('keeps what the reader chose over the defaults of the same content type', async () => {
    const { engine } = await setup('manga')
    engine.setReading({ mode: 'double' })
    await engine.load(item('manga'), { signal: new AbortController().signal })
    expect(engine.reading.state).toEqual({ direction: 'rtl', mode: 'double' })
  })

  it('announces a reading change so the UI redraws', async () => {
    const { engine, events } = await setup()
    events.length = 0
    engine.setReading({ direction: 'ltr' })
    expect(engine.reading.state.direction).toBe('ltr')
    expect(events).toContainEqual({ type: 'timeupdate' })
  })
})
