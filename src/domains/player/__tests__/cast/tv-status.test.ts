import { describe, expect, it } from 'vitest'

import { statusTextOf } from '@player/components/cast-tv/status'

describe('tv status text', () => {
  it('names what plays for the other devices', () => {
    expect(
      statusTextOf({ seriesTitle: 'Frieren', episode: 7, title: 'A Fairy' })
    ).toBe('Frieren · E7 · A Fairy')
    expect(statusTextOf({ title: 'Gurenge', artist: 'LiSA' })).toBe(
      'Gurenge · LiSA'
    )
    expect(statusTextOf(undefined)).toBeUndefined()
  })
})
