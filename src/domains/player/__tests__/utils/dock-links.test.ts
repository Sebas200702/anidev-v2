import { readDockLinks } from '@player/utils/dock-links'
import { describe, expect, it } from 'vitest'

describe('readDockLinks', () => {
  it('reads the previous and next links with the next card data', () => {
    expect(
      readDockLinks({
        previousHref: '/anime/1/episode/2',
        nextHref: '/anime/1/episode/4',
        nextNumber: '4',
        nextTitle: 'Un viaje',
        nextImageUrl: '/e4.jpg',
      } as unknown as DOMStringMap)
    ).toEqual({
      previousHref: '/anime/1/episode/2',
      nextHref: '/anime/1/episode/4',
      nextNumber: 4,
      nextTitle: 'Un viaje',
      nextImageUrl: '/e4.jpg',
    })
  })

  it('drops external and missing values', () => {
    const links = readDockLinks({
      previousHref: 'https://evil.test/x',
      nextHref: '//evil.test/x',
      nextNumber: 'abc',
    } as unknown as DOMStringMap)
    expect(links).toEqual({
      previousHref: undefined,
      nextHref: undefined,
      nextNumber: undefined,
      nextTitle: undefined,
      nextImageUrl: undefined,
    })
    expect(readDockLinks(undefined)).toEqual({})
  })
})
