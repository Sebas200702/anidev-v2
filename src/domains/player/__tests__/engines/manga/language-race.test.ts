/**
 * Language picks that a later pick supersedes show nothing and save nothing.
 *
 * @module domains/player/__tests__/engines/manga/language-race
 */
import { MangaProgressStore, MangaReaderEngine } from '@player/engines/manga'
import { describe, expect, it } from 'vitest'
import {
  fixtureMangaItem,
  memoryStorage,
} from '@player/__tests__/helpers/manga-fixtures'
import { GatedMangaSource } from '@player/__tests__/helpers/manga-gated-source'

describe('superseded language switch', () => {
  it('records progress only for the chapter finally shown', async () => {
    const source = new GatedMangaSource()
    const storage = memoryStorage()
    const engine = new MangaReaderEngine({
      source,
      progress: new MangaProgressStore(storage),
      preloadImage: () => () => {},
    })
    await engine.load(fixtureMangaItem('Ch', 'en-2', 'en'), {
      signal: new AbortController().signal,
    })
    source.holdNext('es')
    const first = engine.switchLanguage('es')
    const second = engine.switchLanguage('en')
    expect(await second).toMatchObject({ chapterId: 'en-2' })
    source.release()
    expect(await first).toBeNull()
    expect(engine.hasPendingSwitch()).toBe(false)
    expect(engine.getRef()?.chapterId).toBe('en-2')
    expect(
      storage.getItem('anidev:manga:progress:guest:fixture:1:es-2')
    ).toBeNull()
  })

  it('a superseded pick settles quietly with no pending switch left over', async () => {
    const source = new GatedMangaSource()
    const engine = new MangaReaderEngine({
      source,
      preloadImage: () => () => {},
    })
    await engine.load(fixtureMangaItem('Ch', 'en-2', 'en'), {
      signal: new AbortController().signal,
    })
    source.holdNext('es')
    const first = engine.switchLanguage('es')
    const second = engine.switchLanguage('en')
    expect(engine.hasPendingSwitch()).toBe(true)
    source.release()
    await Promise.all([first, second])
    expect(engine.hasPendingSwitch()).toBe(false)
  })
})
