import { describe, expect, it } from 'vitest'
import {
  buildMagazinePageMeta,
  buildStudioPageMeta,
} from '@producer/utils/page-meta'

describe('producer page meta', () => {
  it('studio: word-boundary description and tab canonical', () => {
    const meta = buildStudioPageMeta(
      {
        malId: 1,
        name: 'Studio Pierrot',
        slug: 'studio-pierrot',
        about: 'x '.repeat(200),
      },
      'anime'
    )
    expect(meta.title).toBe('Studio Pierrot Anime Productions - AniDev')
    expect(meta.url).toBe('/studio/1/studio-pierrot/anime')
    expect(meta.description.length).toBeLessThanOrEqual(155)
  })

  it('studio without about uses the fallback', () => {
    expect(
      buildStudioPageMeta(
        {
          malId: 1,
          name: 'Studio Pierrot',
          slug: 'studio-pierrot',
          about: null,
        },
        'overview'
      ).description
    ).toBe('Studio Pierrot: anime produced by the studio, on AniDev.')
  })

  it('magazine overview', () => {
    const meta = buildMagazinePageMeta(
      { malId: 3, name: 'Shonen Jump', slug: 'shonen-jump', series: 1200 },
      'overview'
    )
    expect(meta.title).toBe('Shonen Jump - Manga Magazine - AniDev')
    expect(meta.description).toContain('1,200 manga series')
  })
})
