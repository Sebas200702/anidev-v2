/**
 * A chapter the source lists but has no pages for opens as the same chapter
 * number in another language, on a fresh load and on in-app navigation alike.
 *
 * @module domains/player/__tests__/engines/manga/pageless-chapter
 */
import { MangaReaderEngine } from '@player/engines/manga'
import {
  type ChapterRef,
  FixtureMangaSource,
  buildFixtureChapters,
  buildFixturePages,
} from '@player/manga-sources'
import { describe, expect, it, vi } from 'vitest'
import { fixtureMangaItem } from '@player/__tests__/helpers/manga-fixtures'

const chapters = [
  ...buildFixtureChapters(),
  ...[1, 2, 3].map((n) => ({
    chapterId: `pt-${n}`,
    number: n,
    language: 'pt',
    title: null,
    pageCount: 8,
  })),
]

/** `en-2` is listed in every language but readable only in `pt` and `es`. */
const open = async (options: {
  chapterId: string
  language: string
  preferred?: string
  empty?: string[]
  origin?: 'auto'
  source?: FixtureMangaSource
}) => {
  const empty = options.empty ?? ['en-2']
  const source =
    options.source ??
    new FixtureMangaSource(
      chapters,
      Object.fromEntries(empty.map((id) => [id, []]))
    )
  const engine = new MangaReaderEngine({
    source,
    preloadImage: () => () => {},
    preferredLanguage: () => options.preferred,
  })
  const named = fixtureMangaItem('Ch', options.chapterId, options.language)
  await engine.load(
    { ...named, origin: options.origin },
    { signal: new AbortController().signal }
  )
  return engine
}

describe('chapter without pages', () => {
  it('opens the same number in the preferred language and says so', async () => {
    const engine = await open({
      chapterId: 'en-2',
      language: 'en',
      preferred: 'pt',
    })
    expect(engine.getRef()).toEqual({
      mangaId: '1',
      chapterId: 'pt-2',
      language: 'pt',
    })
    expect(engine.getPages()).toHaveLength(8)
    expect(engine.getUnavailableLanguage()).toBe('en')
  })

  it('falls back to any language when the preferred one lacks it too', async () => {
    const engine = await open({
      chapterId: 'en-2',
      language: 'en',
      preferred: 'es',
      empty: ['en-2', 'es-2'],
    })
    expect(engine.getRef()?.chapterId).toBe('pt-2')
  })

  it('keeps the chapter as named when no language has pages', async () => {
    const engine = await open({
      chapterId: 'en-2',
      language: 'en',
      empty: ['en-2', 'es-2', 'pt-2'],
    })
    expect(engine.getRef()?.chapterId).toBe('en-2')
    expect(engine.getPages()).toHaveLength(0)
  })

  it('opens a chapter that has pages exactly as named', async () => {
    const engine = await open({
      chapterId: 'en-3',
      language: 'en',
      preferred: 'pt',
    })
    expect(engine.getRef()?.chapterId).toBe('en-3')
    expect(engine.getUnavailableLanguage()).toBeNull()
  })
})

describe('page requests of a superseded load', () => {
  it('hands the load signal to the source', async () => {
    const seen: Array<AbortSignal | undefined> = []
    class Spy extends FixtureMangaSource {
      override async getPages(ref: ChapterRef, signal?: AbortSignal) {
        seen.push(signal)
        return buildFixturePages(ref.chapterId)
      }
    }
    const controller = new AbortController()
    const engine = new MangaReaderEngine({
      source: new Spy(),
      preloadImage: () => () => {},
    })
    await engine.load(fixtureMangaItem('Ch', 'en-1', 'en'), {
      signal: controller.signal,
    })
    expect(seen[0]).toBe(controller.signal)
    vi.restoreAllMocks()
  })
})
