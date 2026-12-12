import { describe, expect, it } from 'vitest'
import { FixtureMangaSource } from '@player/manga-sources'

describe('FixtureMangaSource', () => {
  const source = new FixtureMangaSource()

  it('offers several languages with the same chapter numbers', async () => {
    expect(await source.listLanguages()).toEqual(['en', 'es'])
    const en = await source.listChapters('1', 'en')
    const es = await source.listChapters('1', 'es')
    expect(es.map((c) => c.number)).toEqual(en.map((c) => c.number))
  })

  it('serves pages for known chapters and none for unknown ones', async () => {
    const ref = { mangaId: '1', chapterId: 'en-1', language: 'en' }
    expect((await source.getPages(ref)).length).toBeGreaterThan(0)
    expect(await source.getPages({ ...ref, chapterId: 'nope' })).toEqual([])
  })
})
