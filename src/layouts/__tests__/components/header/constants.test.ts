import { describe, expect, it } from 'vitest'
import { HEADER_NAV } from '@layouts/components/header/constants'
import { isNavTabActive } from '@components/bottom-nav/state'
import { NAV_ICON_NAMES } from '@components/nav-icon/constants'

const currentAt = (pathname: string) =>
  HEADER_NAV.filter((item) => isNavTabActive(pathname, item.match)).map(
    (item) => item.label
  )

describe('HEADER_NAV', () => {
  it('lists the landings, the calendar, the news and AniParty in order', () => {
    expect(HEADER_NAV.map((item) => [item.label, item.href])).toEqual([
      ['Anime', '/anime'],
      ['Manga', '/manga'],
      ['Music', '/music'],
      ['Calendar', '/calendar'],
      ['News', '/news'],
      ['AniParty', '/party'],
    ])
  })

  it('marks the section of detail and search pages as current', () => {
    expect(currentAt('/anime/1/slug')).toEqual(['Anime'])
    expect(currentAt('/search/manga')).toEqual(['Manga'])
    expect(currentAt('/artist/1/slug')).toEqual(['Music'])
    expect(currentAt('/calendar')).toEqual(['Calendar'])
    expect(currentAt('/search/characters')).toEqual([])
  })

  it('gives every catalog link a known nav icon', () => {
    for (const item of HEADER_NAV) {
      expect(NAV_ICON_NAMES).toContain(item.icon)
    }
  })

  it('draws a different icon for each link', () => {
    const icons = HEADER_NAV.map((item) => item.icon)
    expect(new Set(icons).size).toBe(icons.length)
  })
})
