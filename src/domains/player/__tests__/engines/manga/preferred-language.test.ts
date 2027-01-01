/**
 * Unit tests for how the reader's preferred language meets an opened chapter.
 *
 * @module domains/player/__tests__/engines/manga/preferred-language
 */
import { MangaProgressStore, MangaReaderEngine } from '@player/engines/manga'
import { applyPreferredLanguage } from '@player/engines/manga/preferred-language'
import { FixtureMangaSource } from '@player/manga-sources'
import { describe, expect, it } from 'vitest'
import {
  fixtureMangaItem,
  memoryStorage,
} from '@player/__tests__/helpers/manga-fixtures'

const item = (chapterId: string, language: string) =>
  fixtureMangaItem('Chapter', chapterId, language)

const open = async (
  preferred: string | undefined,
  chapterId = 'en-2',
  origin?: 'auto'
) => {
  const storage = memoryStorage()
  const progress = new MangaProgressStore(storage)
  const engine = new MangaReaderEngine({
    source: new FixtureMangaSource(),
    preloadImage: () => () => {},
    preferredLanguage: () => preferred,
    progress,
  })
  const opened = { ...item(chapterId, chapterId.split('-')[0] ?? 'en'), origin }
  await engine.load(opened, {
    signal: new AbortController().signal,
  })
  return { engine, storage }
}

describe('preferred language on load', () => {
  it('honours the opened chapter id even when another language is preferred', async () => {
    const { engine, storage } = await open('es')
    expect(engine.getRef()).toEqual({
      mangaId: '1',
      chapterId: 'en-2',
      language: 'en',
    })
    expect(engine.getUnavailableLanguage()).toBeNull()
    engine.seek(3)
    engine.destroy()
    expect(storage.getItem('anidev:manga:progress:guest:fixture:1:en-2')).toBe(
      '3'
    )
    expect(
      storage.getItem('anidev:manga:progress:guest:fixture:1:es-2')
    ).toBeNull()
  })

  it('swaps a chapter the player queued itself for the preferred language', async () => {
    const { engine } = await open('es', 'en-2', 'auto')
    expect(engine.getRef()?.chapterId).toBe('es-2')
  })

  it('opens a chapter of the preferred language as is', async () => {
    const { engine } = await open('es', 'es-2')
    expect(engine.getRef()?.chapterId).toBe('es-2')
  })

  it('does nothing without a stored preference', async () => {
    const { engine } = await open(undefined)
    expect(engine.getRef()?.chapterId).toBe('en-2')
  })

  it('gives a catalog chapter (no source yet) the preferred language', async () => {
    const catalog = item('n12', 'en')
    const { item: picked } = await applyPreferredLanguage(
      new FixtureMangaSource(),
      catalog,
      'es'
    )
    expect(picked.payload.language).toBe('es')
  })
  it('keeps the variant being read for a catalog chapter', async () => {
    const { item: picked } = await applyPreferredLanguage(
      new FixtureMangaSource(),
      item('n12', 'es'),
      'es-419'
    )
    expect(picked.payload.language).toBe('es')
  })
})
