import { describe, expect, it } from 'vitest'
import {
  getDecadeHref,
  getDrillView,
  getPositionHref,
} from '@people/components/person-details/drill'
import type { PersonProfile, PersonStats } from '@people/types'

const profile = { malId: 65, name: 'Mamoru Miyano' } as PersonProfile
const stats = {
  animeByDecade: [{ decade: 2010, count: 60 }],
  positions: [{ name: 'Theme Song Performance', count: 9 }],
} as PersonStats

describe('drill links', () => {
  it('builds shareable, anchored URLs', () => {
    expect(getDecadeHref(profile, 2010)).toMatch(/\?decade=2010#decades$/)
    expect(getPositionHref(profile, 'Theme Song Performance')).toMatch(
      /\?position=Theme%20Song%20Performance#positions$/
    )
  })
})

describe('getDrillView', () => {
  it('offers more while the total exceeds what is shown', () => {
    const view = getDrillView(
      profile,
      stats,
      { kind: 'decade', decade: 2010, limit: 24 },
      24
    )
    expect(view).toMatchObject({ title: '2010s', total: 60, moreCount: 24 })
    expect(view.moreHref).toMatch(/\?decade=2010&show=48#decades$/)
    expect(view.clearHref).toMatch(/#decades$/)
  })

  it('has no more link once everything is shown', () => {
    const view = getDrillView(
      profile,
      stats,
      { kind: 'position', position: 'Theme Song Performance', limit: 24 },
      9
    )
    expect(view).toMatchObject({ total: 9, moreCount: 0 })
    expect(view.moreHref).toBeUndefined()
  })
})
