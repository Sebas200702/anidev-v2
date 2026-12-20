/**
 * Cast target of the manga engine: the page image on screen (S6).
 *
 * @module domains/player/__tests__/engines/manga/cast-target
 */
import {
  buildPageTarget,
  imageFormatOf,
  MangaReaderEngine,
} from '@player/engines/manga'
import { FixtureMangaSource, type MangaPage } from '@player/manga-sources'
import { toContentType } from '@player/cast/receiver/util'
import { fixtureMangaItem } from '@player/__tests__/helpers/manga-fixtures'
import { describe, expect, it } from 'vitest'

const SIG = 'a'.repeat(64)

const setup = async () => {
  const engine = new MangaReaderEngine({
    source: new FixtureMangaSource(),
    preloadImage: () => () => {},
  })
  const load = () =>
    engine.load(fixtureMangaItem('Chapter 1', 'en-1', 'en'), {
      signal: new AbortController().signal,
    })
  return { engine, load }
}

describe('MangaReaderEngine.castTarget', () => {
  it('has nothing to cast before a chapter loads', async () => {
    const { engine } = await setup()
    expect(engine.castTarget()).toBeUndefined()
    expect(engine.capabilities.cast).toBe(true)
  })

  it('offers the current page image, following page turns', async () => {
    const { engine, load } = await setup()
    await load()
    const [first, second] = engine.getPages()
    expect(engine.castTarget()).toMatchObject({
      url: first?.url,
      title: 'Chapter 1',
      position: 0,
    })
    expect(engine.castTarget()?.subtitle).toContain('Page 1 / 8')
    engine.seek(1)
    expect(engine.castTarget()?.url).toBe(second?.url)
    expect(engine.castTarget()?.subtitle).toContain('Page 2 / 8')
  })

  it('forgets the target once destroyed', async () => {
    const { engine, load } = await setup()
    await load()
    engine.destroy()
    expect(engine.castTarget()).toBeUndefined()
  })
})

describe('buildPageTarget metadata', () => {
  const page = { url: '/media/manga/page/1.jpg' } as MangaPage
  const chapter = {
    ...fixtureMangaItem('Berserk', 'en-1', 'en'),
    subtitle: 'Chapter 1',
  }

  it('shows the chapter, the page number and the cover', () => {
    const { metadata } = buildPageTarget(
      { ...chapter, artworkUrl: '/media/cover.jpg' },
      page,
      1,
      8
    )
    expect(metadata).toEqual({
      kind: 'manga',
      title: 'Berserk',
      subtitle: 'Chapter 1 · Page 2 / 8',
      images: ['/media/cover.jpg'],
    })
  })

  it('falls back to the page on screen without a cover', () => {
    expect(buildPageTarget(chapter, page, 0, 8).metadata?.images).toEqual([
      '/media/manga/page/1.jpg',
    ])
  })
})

describe('imageFormatOf', () => {
  it('reads a known image extension', () => {
    expect(imageFormatOf('/p/1.WEBP?x=1')).toBe('webp')
    expect(toContentType(imageFormatOf('/p/1.png'))).toBe('image/png')
  })

  it('does not read a signed URL signature as the extension', () => {
    const url = `/media/manga/page/tok.${SIG}`
    expect(imageFormatOf(url)).toBe('image')
    expect(toContentType(imageFormatOf(url))).toMatch(/^image\//)
  })
})
