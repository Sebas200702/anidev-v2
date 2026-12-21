import { describe, expect, it } from 'vitest'
import { buildMangaPageMeta } from '@manga/utils/page-meta'

const manga = {
  malId: 2,
  title: 'Berserk',
  slug: 'berserk',
  synopsis: `${'Guts wanders. '.repeat(30)}[Written by MAL Rewrite]`,
}

describe('buildMangaPageMeta', () => {
  it('trims the synopsis and uses book', () => {
    const meta = buildMangaPageMeta(manga, 'overview')
    expect(meta.title).toBe('Berserk (Manga) - AniDev')
    expect(meta.description.length).toBeLessThanOrEqual(155)
    expect(meta.description).not.toContain('MAL Rewrite')
    expect(meta.url).toBe('/manga/2/berserk')
    expect(meta.ogType).toBe('book')
  })

  it('tab: own title and canonical', () => {
    const meta = buildMangaPageMeta(manga, 'chapters')
    expect(meta.title).toBe('Berserk Chapters - AniDev')
    expect(meta.url).toBe('/manga/2/berserk/chapters')
    expect(meta.imageUrl).toBe('/og/manga/2/chapters.png')
  })
})
