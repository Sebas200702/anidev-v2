/**
 * Unit tests for opening a chapter in the reader's preferred language.
 *
 * @module domains/player/__tests__/engines/manga/preferred-language
 */
import { MangaReaderEngine } from '@player/engines/manga'
import { FixtureMangaSource } from '@player/manga-sources'
import { describe, expect, it } from 'vitest'
import { fixtureMangaItem } from '@player/__tests__/helpers/manga-fixtures'

const item = (chapterId: string, language: string) =>
  fixtureMangaItem('Chapter', chapterId, language)

const open = async (
  preferred: string | undefined,
  chapterId = 'en-2',
  language = 'en'
) => {
  const engine = new MangaReaderEngine({
    source: new FixtureMangaSource(),
    preloadImage: () => () => {},
    preferredLanguage: () => preferred,
  })
  await engine.load(item(chapterId, language), {
    signal: new AbortController().signal,
  })
  return engine
}

describe('preferred language on load', () => {
  it('opens the same chapter number in the preferred language', async () => {
    const engine = await open('es')
    expect(engine.getRef()).toEqual({
      mangaId: '1',
      chapterId: 'es-2',
      language: 'es',
    })
    expect(engine.getUnavailableLanguage()).toBeNull()
  })

  it('keeps the item language when it already is the preferred one', async () => {
    const engine = await open('en')
    expect(engine.getRef()?.chapterId).toBe('en-2')
  })

  it('falls back to the item language and reports the missing one', async () => {
    const engine = await open('fr')
    expect(engine.getRef()?.chapterId).toBe('en-2')
    expect(engine.getUnavailableLanguage()).toBe('fr')
  })

  it('does nothing without a stored preference', async () => {
    const engine = await open(undefined)
    expect(engine.getRef()?.chapterId).toBe('en-2')
    expect(engine.getUnavailableLanguage()).toBeNull()
  })

  it('does not report a regional variant of the language being read', async () => {
    const engine = await open('es-419', 'es-2', 'es')
    expect(engine.getRef()?.chapterId).toBe('es-2')
    expect(engine.getUnavailableLanguage()).toBeNull()
  })

  it('still reports a regional variant when reading another language', async () => {
    const engine = await open('es-419')
    expect(engine.getRef()?.chapterId).toBe('en-2')
    expect(engine.getUnavailableLanguage()).toBe('es-419')
  })
})
