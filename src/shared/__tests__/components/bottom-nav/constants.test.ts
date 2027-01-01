import { describe, expect, it } from 'vitest'
import { BOTTOM_NAV_ITEMS } from '@components/bottom-nav/constants'
import { FOOTER_COLUMNS } from '@components/footer/constants'

const pairs = (items: readonly { label: string; href: string }[]) =>
  items.map((item) => [item.label, item.href])

describe('navigation links', () => {
  it('draws Calendar instead of Party in the phone tab bar', () => {
    expect(pairs(BOTTOM_NAV_ITEMS)).toEqual([
      ['Home', '/'],
      ['Anime', '/anime'],
      ['Manga', '/manga'],
      ['Music', '/music'],
      ['Calendar', '/calendar'],
      ['News', '/news'],
    ])
  })

  it('browses the landings and the calendar from the footer', () => {
    expect(pairs(FOOTER_COLUMNS[0].links)).toEqual([
      ['Anime', '/anime'],
      ['Manga', '/manga'],
      ['Music', '/music'],
      ['Calendar', '/calendar'],
      ['News', '/news'],
      ['TV mode', '/tv'],
    ])
  })
})
