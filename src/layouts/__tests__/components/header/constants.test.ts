import { describe, expect, it } from 'vitest'
import { HEADER_NAV } from '@layouts/components/header/constants'
import { NAV_ICON_NAMES } from '@components/nav-icon/constants'

describe('HEADER_NAV', () => {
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
