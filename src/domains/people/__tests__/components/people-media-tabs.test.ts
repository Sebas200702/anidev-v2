import { describe, expect, it } from 'vitest'
import { buildBentoTiles } from '@anime/components/anime-media-gallery/bento'
import { countGridHoles } from '@anime/components/anime-media-gallery/packing'
import { getCharacterTabs } from '@people/components/character-details/helpers'
import {
  getMediaSectionProps,
  toPortraitItems,
} from '@people/components/media-section/helpers'
import { getPersonTabs } from '@people/components/person-details/helpers'
import {
  characterProfileFixture,
  personProfileFixture,
} from '@people/showcase/fixtures-profile'
import { mediaItemsFixture } from '@people/showcase/fixtures-media'

const PAGES = [
  {
    name: 'character',
    tabs: (count: number) =>
      getCharacterTabs(characterProfileFixture, {
        total: 1,
        media: mediaItemsFixture(count),
      }),
  },
  {
    name: 'staff',
    tabs: (count: number) =>
      getPersonTabs(personProfileFixture, {
        media: mediaItemsFixture(count),
      }),
  },
]

describe.each(PAGES)('$name media tab', ({ tabs }) => {
  it('is absent without images', () => {
    expect(tabs(0).map(({ id }) => id)).not.toContain('media')
  })

  it.each([1, 3])('is last and labelled with %i image(s)', (count) => {
    expect(tabs(count).at(-1)).toMatchObject({
      id: 'media',
      label: 'Media',
      count,
    })
    expect(tabs(count).at(-1)?.href).toMatch(/\/media$/)
  })
})

describe('getMediaSectionProps', () => {
  const href = '/staff/81/mizuki-nana/media'

  it.each([0, 1])('hides the Overview preview with %i images', (count) => {
    expect(
      getMediaSectionProps('overview', mediaItemsFixture(count), href)
    ).toBeUndefined()
  })

  it('previews two or more images on Overview, linking to the tab', () => {
    expect(
      getMediaSectionProps('overview', mediaItemsFixture(2), href)
    ).toEqual({
      hasKindLabels: false,
      limit: 9,
      phoneLimit: 4,
      viewAllHref: href,
    })
  })

  it('shows every image on the media tab and nothing on other tabs', () => {
    expect(getMediaSectionProps('media', mediaItemsFixture(1), href)).toEqual({
      hasKindLabels: false,
    })
    expect(
      getMediaSectionProps('roles', mediaItemsFixture(5), href)
    ).toBeUndefined()
  })
})

describe('toPortraitItems', () => {
  it('names every image a portrait instead of its stored type', () => {
    const items = mediaItemsFixture(2)
    expect(toPortraitItems(items)).toEqual(
      items.map((item) => ({ ...item, label: 'Portrait' }))
    )
  })
})

describe('portrait-only gallery layout', () => {
  it.each([1, 2, 3, 4, 5, 20, 23])(
    'keeps all %i portraits, upright, with no gap before the last row',
    (count) => {
      const shapes = buildBentoTiles(mediaItemsFixture(count)).map(
        ({ shape }) => shape
      )
      expect(shapes).toHaveLength(count)
      expect(shapes.every((s) => s === 'tall' || s === 'big')).toBe(true)
      for (const columns of [2, 4]) {
        // A tall tile is two rows: only the unfilled end of one band is free.
        expect(countGridHoles(shapes, columns)).toBeLessThan(columns * 2)
      }
    }
  )
})
