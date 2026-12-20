/**
 * The page requests of a chapter's fallback languages belong to the load that
 * started them: a superseded load cancels them too.
 *
 * @module domains/player/__tests__/engines/manga/pageless-abort
 */
import { MangaReaderEngine } from '@player/engines/manga'
import {
  type ChapterRef,
  FixtureMangaSource,
  buildFixtureChapters,
  buildFixturePages,
} from '@player/manga-sources'
import { describe, expect, it } from 'vitest'
import { fixtureMangaItem } from '@player/__tests__/helpers/manga-fixtures'

/** Records the signal of every page request, by chapter. */
class Spy extends FixtureMangaSource {
  readonly seen: Array<[string, AbortSignal | undefined]> = []
  override async getPages(ref: ChapterRef, signal?: AbortSignal) {
    this.seen.push([ref.chapterId, signal])
    return ref.chapterId === 'en-2' ? [] : buildFixturePages(ref.chapterId)
  }
}

const load = async (chapterId: string, preferred?: string, origin?: 'auto') => {
  const source = new Spy(buildFixtureChapters())
  const engine = new MangaReaderEngine({
    source,
    preloadImage: () => () => {},
    preferredLanguage: () => preferred,
  })
  const controller = new AbortController()
  const item = fixtureMangaItem('Ch', chapterId, chapterId.slice(0, 2))
  await engine.load({ ...item, origin }, { signal: controller.signal })
  return { source, controller }
}

describe('fallback page requests', () => {
  it('carry the load signal when the named chapter has no pages', async () => {
    const { source, controller } = await load('en-2')
    expect(source.seen.map(([id]) => id)).toContain('es-2')
    for (const [, signal] of source.seen) expect(signal).toBe(controller.signal)
  })

  it('carry the load signal when the preferred language is tried first', async () => {
    const { source, controller } = await load('en-3', 'es', 'auto')
    expect(source.seen.map(([id]) => id)).toContain('es-3')
    for (const [, signal] of source.seen) expect(signal).toBe(controller.signal)
  })

  it('keep the named chapter on the same signal', async () => {
    const { source, controller } = await load('en-1')
    expect(source.seen).toEqual([['en-1', controller.signal]])
  })
})
