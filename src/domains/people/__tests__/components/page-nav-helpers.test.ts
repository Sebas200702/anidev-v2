import { describe, expect, it } from 'vitest'
import { getPageHref } from '@people/components/page-nav/helpers'

describe('getPageHref', () => {
  it('keeps the bare path on page 1 and adds ?page=N after', () => {
    expect(getPageHref('/staff/1/x/credits', 1)).toBe('/staff/1/x/credits')
    expect(getPageHref('/staff/1/x/credits', 3)).toBe(
      '/staff/1/x/credits?page=3'
    )
  })

  it('appends to an existing query so a filter survives paging', () => {
    expect(getPageHref('/staff/1/x/roles?decade=2010s', 1)).toBe(
      '/staff/1/x/roles?decade=2010s'
    )
    expect(getPageHref('/staff/1/x/roles?decade=2010s', 2)).toBe(
      '/staff/1/x/roles?decade=2010s&page=2'
    )
  })
})
