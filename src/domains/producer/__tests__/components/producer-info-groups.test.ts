import { describe, expect, it, vi } from 'vitest'
import { buildMagazineInfoGroups } from '@producer/components/magazine-page/info-groups'
import { buildStudioInfoGroups } from '@producer/components/studio-page/info-groups'
import { magazinePageFixture } from '@producer/showcase/fixtures-magazine'
import { studioPageFixture } from '@producer/showcase/fixtures-studio'

// The page loaders of the utils barrels reach the database.
vi.mock('@producer/utils/studio-page/util', () => ({}))
vi.mock('@producer/utils/magazine-page/util', () => ({}))

describe('buildStudioInfoGroups', () => {
  const out = JSON.stringify(buildStudioInfoGroups(studioPageFixture))

  it('keeps the company facts, genres and links', () => {
    expect(out).toContain('Suginami, Tokyo')
    expect(out).toContain('Bandai Namco Filmworks')
    expect(out).toContain('サンライズ')
    expect(out).toContain('https://example.com/')
  })

  it('leaves to the hero what the hero says', () => {
    for (const label of [
      'Role',
      'Established',
      'Anime',
      'Avg. score',
      'Active',
    ]) {
      expect(out).not.toContain(`"label":"${label}"`)
    }
  })
})

describe('buildMagazineInfoGroups', () => {
  it('draws the top series as a card and keeps the publisher', () => {
    const top = {
      malId: 13,
      title: 'One Piece',
      type: 'manga',
      year: 1997,
      imageUrl: '/c.jpg',
      smallImageUrl: '/s.jpg',
    }
    const groups = buildMagazineInfoGroups({
      ...magazinePageFixture,
      popular: [top as never],
    })
    const out = JSON.stringify(groups)
    expect(groups[0]?.title).toBe('Top series')
    expect(out).toContain('/manga/13/one-piece')
    expect(out).toContain('"label":"Publisher"')
    expect(out).not.toContain('"label":"Series"')
  })
})
